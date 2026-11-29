
from pathlib import Path
from functools import lru_cache
import pandas as pd

# Project directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Master dataset
DATA_PATH = BASE_DIR / "data" / "07_finsight_master_50k.csv"


@lru_cache(maxsize=1)
def load_dataset():

    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH, low_memory=False)

    return df


def get_dataset_info():

    df = load_dataset()

    return {
        "dataset": DATA_PATH.name,
        "total_records": int(len(df)),
        "total_columns": int(len(df.columns)),
        "total_users": int(df["user_id"].nunique()),
        "columns": df.columns.tolist(),
        "status": "loaded"
    }


if __name__ == "__main__":

    info = get_dataset_info()

    print("\nFinSight AI - Data Engine")
    print("-" * 40)

    for key, value in info.items():
        print(f"{key}: {value}")
