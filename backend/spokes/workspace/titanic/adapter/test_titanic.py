import pandas as pd
import pytest

from backend.spokes.workspace.titanic.adapter.submit_titanic import STRATEGIES, load_train


@pytest.fixture(scope="module")
def train_data() -> tuple[pd.DataFrame, pd.Series]:
    return load_train()


class TestTitanic:
    @pytest.mark.parametrize("strategy_class", STRATEGIES, ids=lambda c: c.name)
    def test_strategy_score(self, strategy_class, train_data):
        train, label = train_data
        score = strategy_class().execute(train, label)
        print(f"{strategy_class.name}: {score['mean']:.4f} ± {score['std']:.4f}")
        assert 0.0 <= score["mean"] <= 1.0
        assert score["std"] >= 0.0
