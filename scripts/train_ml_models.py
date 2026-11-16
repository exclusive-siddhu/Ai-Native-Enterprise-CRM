import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.ml.train import train_all_models

if __name__ == "__main__":
    train_all_models()
    print("Successfully trained ML models and updated metrics.json.")
