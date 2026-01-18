import pandas as pd
import io
from typing import List, Dict, Any

def process_csv_file(file_content: bytes) -> List[Dict[str, Any]]:
    """
    Process CSV file and extract features for prediction.
    Expected columns: age, GENDER, DISEASE, TOTALCOST, observed_days
    """
    try:
        df = pd.read_csv(io.BytesIO(file_content))
        
        # Validate required columns
        required_cols = ['age', 'GENDER', 'DISEASE', 'TOTALCOST', 'observed_days']
        missing_cols = [col for col in required_cols if col not in df.columns]
        
        if missing_cols:
            raise ValueError(f"Missing required columns: {missing_cols}")
        
        # Convert to list of dicts
        records = df[required_cols].to_dict('records')
        
        # Ensure proper data types
        for record in records:
            record['age'] = int(record['age'])
            record['TOTALCOST'] = float(record['TOTALCOST'])
            record['observed_days'] = int(record['observed_days'])
        
        return records
    
    except Exception as e:
        raise ValueError(f"Error processing CSV: {str(e)}")


def validate_csv_row(row: Dict[str, Any]) -> bool:
    """Validate a single CSV row"""
    try:
        assert isinstance(row.get('age'), (int, float)) and 1 <= row['age'] <= 120
        assert row.get('GENDER') in ['Male', 'Female', 'Other']
        assert isinstance(row.get('DISEASE'), str) and len(row['DISEASE']) > 0
        assert isinstance(row.get('TOTALCOST'), (int, float)) and row['TOTALCOST'] >= 0
        assert isinstance(row.get('observed_days'), (int, float)) and row['observed_days'] > 0
        return True
    except:
        return False
