"""
Model Registry for tracking trained models with user-friendly metadata.
"""
import json
import os
from pathlib import Path
from datetime import datetime
from typing import Optional, List, Dict, Any
import uuid


class ModelRegistry:
    """
    Manages a registry of trained models with metadata for user-friendly display.
    
    Instead of exposing cryptic filenames like 'random_forest_PTS_20251212_233603.pkl',
    users see friendly entries like 'LeBron James - Points - R²: 0.65'
    """
    
    def __init__(self, models_dir: str = "models"):
        """
        Initialize the model registry.
        
        Args:
            models_dir: Directory where models are stored
        """
        self.models_dir = Path(models_dir)
        self.registry_file = self.models_dir / "registry.json"
        self._ensure_registry_exists()
    
    def _ensure_registry_exists(self):
        """Create the registry file if it doesn't exist."""
        self.models_dir.mkdir(parents=True, exist_ok=True)
        if not self.registry_file.exists():
            self._save_registry([])
    
    def _load_registry(self) -> List[Dict[str, Any]]:
        """Load the registry from disk."""
        try:
            with open(self.registry_file, 'r') as f:
                return json.load(f)
        except (json.JSONDecodeError, FileNotFoundError):
            return []
    
    def _save_registry(self, registry: List[Dict[str, Any]]):
        """Save the registry to disk."""
        with open(self.registry_file, 'w') as f:
            json.dump(registry, f, indent=2, default=str)
    
    def register_model(
        self,
        player_name: str,
        target_column: str,
        model_type: str,
        file_path: str,
        metrics: Dict[str, float],
        feature_importance: Optional[List[Dict[str, Any]]] = None,
        training_config: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Register a newly trained model.
        
        Args:
            player_name: Name of the player
            target_column: What the model predicts (e.g., 'PTS', 'AST')
            model_type: Type of model (e.g., 'random_forest')
            file_path: Path to the saved model file
            metrics: Training metrics (r2, mae, rmse, etc.)
            feature_importance: Optional list of feature importance scores
            training_config: Optional training configuration used
            
        Returns:
            The registered model entry
        """
        registry = self._load_registry()
        
        # Generate a unique, short ID
        model_id = str(uuid.uuid4())[:8]
        
        # Create user-friendly display name
        target_display = self._get_target_display_name(target_column)
        display_name = f"{player_name} - {target_display}"
        
        entry = {
            "id": model_id,
            "display_name": display_name,
            "player_name": player_name,
            "target_column": target_column,
            "target_display": target_display,
            "model_type": model_type,
            "model_type_display": self._get_model_type_display(model_type),
            "file_path": str(file_path),
            "created_at": datetime.now().isoformat(),
            "metrics": {
                "test_r2": round(metrics.get("test_r2", 0), 3),
                "test_mae": round(metrics.get("test_mae", 0), 2),
                "test_rmse": round(metrics.get("test_rmse", 0), 2),
                "train_r2": round(metrics.get("train_r2", 0), 3),
                "n_samples": metrics.get("n_train_samples", 0) + metrics.get("n_test_samples", 0),
            },
            "feature_importance": feature_importance[:10] if feature_importance else None,
            "training_config": training_config,
        }
        
        # Add to registry (newest first)
        registry.insert(0, entry)
        self._save_registry(registry)
        
        return entry
    
    def list_models(self, player_name: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        List all registered models, optionally filtered by player.
        
        Args:
            player_name: Optional player name to filter by
            
        Returns:
            List of model entries
        """
        registry = self._load_registry()
        
        if player_name:
            registry = [m for m in registry if m["player_name"].lower() == player_name.lower()]
        
        # Clean up entries for models that no longer exist on disk
        valid_entries = []
        for entry in registry:
            if Path(entry["file_path"]).exists():
                valid_entries.append(entry)
        
        # If we removed any, save the cleaned registry
        if len(valid_entries) != len(registry):
            self._save_registry(valid_entries)
        
        return valid_entries
    
    def get_model(self, model_id: str) -> Optional[Dict[str, Any]]:
        """
        Get a specific model by ID.
        
        Args:
            model_id: The model's unique ID
            
        Returns:
            Model entry or None if not found
        """
        registry = self._load_registry()
        for entry in registry:
            if entry["id"] == model_id:
                # Verify file still exists
                if Path(entry["file_path"]).exists():
                    return entry
                else:
                    # Model file was deleted, remove from registry
                    self.delete_model(model_id)
                    return None
        return None
    
    def delete_model(self, model_id: str) -> bool:
        """
        Delete a model from the registry and optionally from disk.
        
        Args:
            model_id: The model's unique ID
            
        Returns:
            True if deleted, False if not found
        """
        registry = self._load_registry()
        
        for i, entry in enumerate(registry):
            if entry["id"] == model_id:
                # Delete the model file if it exists
                model_path = Path(entry["file_path"])
                if model_path.exists():
                    try:
                        model_path.unlink()
                    except Exception:
                        pass  # File might be in use
                
                # Remove from registry
                registry.pop(i)
                self._save_registry(registry)
                return True
        
        return False
    
    def get_best_model_for_player(
        self, 
        player_name: str, 
        target_column: str
    ) -> Optional[Dict[str, Any]]:
        """
        Get the best performing model for a player and target.
        
        Args:
            player_name: Player name
            target_column: Target column (e.g., 'PTS')
            
        Returns:
            Best model entry or None
        """
        models = self.list_models(player_name)
        
        # Filter by target column
        matching = [m for m in models if m["target_column"].upper() == target_column.upper()]
        
        if not matching:
            return None
        
        # Sort by test R² (higher is better)
        matching.sort(key=lambda x: x["metrics"].get("test_r2", -999), reverse=True)
        
        return matching[0]
    
    def _get_target_display_name(self, target_column: str) -> str:
        """Convert target column to user-friendly display name."""
        display_names = {
            "PTS": "Points",
            "PTS_NEXT": "Points",
            "AST": "Assists",
            "AST_NEXT": "Assists",
            "REB": "Rebounds",
            "REB_NEXT": "Rebounds",
            "STL": "Steals",
            "STL_NEXT": "Steals",
            "BLK": "Blocks",
            "BLK_NEXT": "Blocks",
            "TOV": "Turnovers",
            "TOV_NEXT": "Turnovers",
            "FG3M": "3-Pointers Made",
            "FG3M_NEXT": "3-Pointers Made",
            "FGM": "Field Goals Made",
            "FGM_NEXT": "Field Goals Made",
        }
        return display_names.get(target_column.upper(), target_column)
    
    def _get_model_type_display(self, model_type: str) -> str:
        """Convert model type to user-friendly display name."""
        display_names = {
            "random_forest": "Random Forest",
            "gradient_boosting": "Gradient Boosting",
            "linear": "Linear Regression",
            "ridge": "Ridge Regression",
        }
        return display_names.get(model_type.lower(), model_type)


# Global registry instance
_registry: Optional[ModelRegistry] = None


def get_registry(models_dir: str = "models") -> ModelRegistry:
    """Get or create the global model registry instance."""
    global _registry
    if _registry is None:
        _registry = ModelRegistry(models_dir)
    return _registry
