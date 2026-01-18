import torch
import numpy as np

class LSTMModel(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.lstm = torch.nn.LSTM(1, 32, batch_first=True)
        self.dropout = torch.nn.Dropout(0.3)
        self.fc = torch.nn.Linear(32, 1)
        self.sigmoid = torch.nn.Sigmoid()

    def forward(self, x):
        x = x.unsqueeze(-1)
        out, _ = self.lstm(x)
        out = self.dropout(out[:, -1, :])
        return self.sigmoid(self.fc(out))

# Load model
model = LSTMModel()
model.load_state_dict(torch.load("models/lstm_model.pt"))
model.eval()

def predict_lstm(sequence):
    seq = torch.tensor(sequence, dtype=torch.float32).unsqueeze(0)
    prob = model(seq).item()

    return {
        "temporal_risk": prob,
        "risk_level": "High" if prob < 0.5 else "Low"
    }
