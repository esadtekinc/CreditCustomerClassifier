import torch.nn as nn


class SegmentClassifier(nn.Module):
    """
    5-input → 3-class neural network for customer segment classification.
    Architecture mirrors the training code exactly.
    """

    def __init__(self):
        super().__init__()
        self.linear_layer_stack = nn.Sequential(
            nn.Linear(5, 16),
            nn.ReLU(),
            nn.Linear(16, 16),
            nn.ReLU(),
            nn.Linear(16, 3),
        )

    def forward(self, x):
        return self.linear_layer_stack(x)
