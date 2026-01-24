
from nba_api.stats.endpoints import teamgamelogs, playergamelogs
from nba_api.stats.static import players, teams
import pandas as pd
import numpy as np
import json
import time

def _normalize_name(name: str) -> str:
    """Normalize a name for comparison (lowercase, remove accents, extra spaces)."""
    import unicodedata
    # Normalize unicode characters (remove accents)
    normalized = unicodedata.normalize('NFKD', name)
    normalized = ''.join(c for c in normalized if not unicodedata.combining(c))
    # Lowercase and strip
    return normalized.lower().strip()


def _get_player_id(player_name: str) -> int:
    """
    Helper function to lookup player ID from player name using static players module.
    Supports fuzzy matching for common misspellings.
    
    Args:
        player_name: Full name of the player (e.g., "LeBron James")
        
    Returns:
        int: Player ID if found, None otherwise
    """
    try:
        # First try exact match
        player_list = players.find_players_by_full_name(player_name)
        if player_list:
            return player_list[0]['id']
        
        # If not found, try fuzzy matching
        all_players = players.get_active_players()
        search_name = _normalize_name(player_name)
        
        best_match = None
        best_score = 0
        
        for player in all_players:
            full_name = player['full_name']
            normalized_full = _normalize_name(full_name)
            
            # Check if search name is contained in player name or vice versa
            if search_name in normalized_full or normalized_full in search_name:
                # Prefer exact substring matches
                score = len(search_name) / max(len(normalized_full), 1)
                if score > best_score:
                    best_score = score
                    best_match = player
                continue
            
            # Calculate similarity score (simple character matching)
            search_parts = search_name.split()
            name_parts = normalized_full.split()
            
            matches = 0
            for sp in search_parts:
                for np in name_parts:
                    # Check if parts are similar (allow 1-2 character difference)
                    if sp == np:
                        matches += 2
                    elif sp in np or np in sp:
                        matches += 1
                    elif len(sp) > 3 and len(np) > 3:
                        # Check first 3 chars match (e.g., "Jason" vs "Jayson")
                        if sp[:3] == np[:3]:
                            matches += 1
            
            score = matches / max(len(search_parts) + len(name_parts), 1)
            if score > best_score and score > 0.3:  # Minimum threshold
                best_score = score
                best_match = player
        
        if best_match:
            print(f"Found player '{best_match['full_name']}' for search '{player_name}'")
            return best_match['id']
        else:
            print(f"Player '{player_name}' not found. Please check the spelling.")
            # Suggest similar names
            suggestions = []
            for player in all_players[:500]:  # Check first 500 active players
                if any(part.lower() in _normalize_name(player['full_name']) 
                       for part in player_name.split() if len(part) > 2):
                    suggestions.append(player['full_name'])
            if suggestions[:5]:
                print(f"Did you mean: {', '.join(suggestions[:5])}?")
            return None
    except Exception as e:
        print(f"Error looking up player '{player_name}': {e}")
        return None


def _get_team_id(team_name_or_abbrev: str) -> int:
    """
    Helper function to lookup team ID from team name or abbreviation using static teams module.
    
    Args:
        team_name_or_abbrev: Team name (e.g., "Los Angeles Lakers") or abbreviation (e.g., "LAL")
        
    Returns:
        int: Team ID if found, None otherwise
    """
    try:
        # Get all teams
        all_teams = teams.get_teams()
        
        # Search by abbreviation or full name
        for team in all_teams:
            if (team['abbreviation'].upper() == team_name_or_abbrev.upper() or 
                team['full_name'].upper() == team_name_or_abbrev.upper() or
                team['nickname'].upper() == team_name_or_abbrev.upper()):
                return team['id']
        
        print(f"Team '{team_name_or_abbrev}' not found")
        return None
        
    except Exception as e:
        print(f"Error looking up team '{team_name_or_abbrev}': {e}")
        return None


def get_player_game_logs(player_name: str, season_type: str = 'Regular Season', season_year: int = 2024, num_seasons: int = 1) -> pd.DataFrame:
    """
    Get game logs for a player across one or more seasons.
    
    Args:
        player_name: Full name of the player (e.g., "LeBron James")
        season_type: Type of season - 'Regular Season' or 'Playoffs'
        season_year: Most recent season year (e.g., 2024 for 2024-2025 season)
        num_seasons: Number of seasons to fetch (1-5). More seasons = more training data.
        
    Returns:
        pd.DataFrame: Game logs DataFrame if successful, None otherwise
    """
    try:
        # Lookup player ID from name
        player_id = _get_player_id(player_name)
        if player_id is None:
            return None
        
        # Limit num_seasons to reasonable range
        num_seasons = max(1, min(5, num_seasons))
        
        all_game_logs = []
        
        for i in range(num_seasons):
            year = season_year - i
            # Format season string (e.g., "2023-24")
            season_str = f"{year-1}-{str(year)[-2:]}"
            
            print(f"Fetching {season_str} {season_type} data...")
            time.sleep(1)  # Rate limiting
            
            try:
                game_logs = playergamelogs.PlayerGameLogs(
                    season_nullable=season_str,
                    season_type_nullable=season_type
                ).get_data_frames()[0]
                
                # Filter for the specific player
                if game_logs is not None and not game_logs.empty:
                    player_logs = game_logs[game_logs['PLAYER_ID'] == player_id]
                    
                    if not player_logs.empty:
                        player_logs = player_logs.copy()
                        player_logs['SEASON'] = season_str
                        all_game_logs.append(player_logs)
                        print(f"  Found {len(player_logs)} games in {season_str}")
            except Exception as e:
                print(f"  Could not fetch {season_str}: {e}")
                continue
        
        if all_game_logs:
            combined = pd.concat(all_game_logs, ignore_index=True)
            # Sort by date
            if 'GAME_DATE' in combined.columns:
                combined = combined.sort_values('GAME_DATE').reset_index(drop=True)
            print(f"Total: {len(combined)} games across {len(all_game_logs)} season(s)")
            return combined
        else:
            print(f"No game logs found for {player_name}")
            return None

    except Exception as e:
        print(f"Error getting game logs for {player_name}: {e}")
        return None


def get_team_stats(team_name_or_abbrev: str, season_type: str = 'Regular Season', season_year: int = 2024) -> pd.DataFrame:
    """
    Get team stats for a team in a given season.
    
    Args:
        team_name_or_abbrev: Team name (e.g., "Los Angeles Lakers") or abbreviation (e.g., "LAL")
        season_type: Type of season - 'Regular Season' or 'Playoffs'
        season_year: Season year (e.g., 2024 for 2024-2025 season)
        
    Returns:
        pd.DataFrame: Team stats DataFrame if successful, None otherwise
    """
    try:
        # Lookup team ID from name/abbreviation
        team_id = _get_team_id(team_name_or_abbrev)
        if team_id is None:
            return None
        
        # Make API call using endpoint
        time.sleep(1)
        team_stats = teamgamelogs.TeamGameLogs(
            team_id=team_id, 
            season_type=season_type, 
            season_year=season_year
        ).get_data_frames()[0]
        
        if team_stats is not None and not team_stats.empty:
            return team_stats
        else:
            print(f"Team stats not found for {team_name_or_abbrev}")
            return None
        
    except Exception as e:
        print(f"Error getting team stats for {team_name_or_abbrev}: {e}")
        return None


def get_player_info(player_name: str) -> dict:
    """
    Get player biographical information from static data.
    
    Args:
        player_name: Full name of the player (e.g., "LeBron James")
        
    Returns:
        dict: Player information dictionary if found, None otherwise
    """
    try:
        player_info = players.find_players_by_full_name(player_name)
        if player_info:
            return player_info[0] if isinstance(player_info, list) else player_info
        else:
            print(f"Player info not found for {player_name}")
            return None
    except Exception as e:
        print(f"Error getting player info for {player_name}: {e}")
        return None


def get_team_info(team_name_or_abbrev: str) -> dict:
    """
    Get team information from static data.
    
    Args:
        team_name_or_abbrev: Team name (e.g., "Los Angeles Lakers") or abbreviation (e.g., "LAL")
        
    Returns:
        dict: Team information dictionary if found, None otherwise
    """
    try:
        # Get all teams
        all_teams = teams.get_teams()
        
        # Search by abbreviation or full name
        for team in all_teams:
            if (team['abbreviation'].upper() == team_name_or_abbrev.upper() or 
                team['full_name'].upper() == team_name_or_abbrev.upper() or
                team['nickname'].upper() == team_name_or_abbrev.upper()):
                print(f"Team info collected successfully for {team_name_or_abbrev}")
                return team
        
        print(f"Team '{team_name_or_abbrev}' not found")
        return None
        
    except Exception as e:
        print(f"Error getting team info for {team_name_or_abbrev}: {e}")
        return None


def save_raw_data(data: dict, file_path: str = None) -> str:
    """
    Save raw data to a JSON file.
    
    Args:
        data: Dictionary of data to save
        file_path: Optional path to save to. If None, uses default data/raw.json
        
    Returns:
        str: Success message or None on error
    """
    from pathlib import Path
    
    if file_path is None:
        # Use relative path from project root
        base_dir = Path(__file__).parent.parent.parent
        file_path = base_dir / "data" / "raw.json"
    else:
        file_path = Path(file_path)
    
    # Ensure directory exists
    file_path.parent.mkdir(parents=True, exist_ok=True)
    
    try:
        with open(file_path, 'w') as f:
            json.dump(data, f, indent=2, default=str)
        return f"Data saved to {file_path}"
    except Exception as e:
        print(f"Error saving data to {file_path}: {e}")
        return None