from sklearn.naive_bayes import GaussianNB

from .learning_strategy import LearningStrategy

class NaiveBayesStrategy(LearningStrategy):
    name = "NaiveBayes"

    def create_model(self):
        return GaussianNB(var_smoothing=1e-2)  # Rare one-hot columns need extra variance smoothing.
