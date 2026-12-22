import math
import random

from ..entities.allocation_request import AllocationRequest
from ..entities.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy

POPULATION_SIZE = 40
GENERATIONS = 60
ELITE_COUNT = 2
MUTATION_RATE = 0.2
SEED = 42


class GeneticStrategy(AllocationStrategy):
    """Search allocations with a genetic algorithm.

    A chromosome is one weight per district. apportion() turns it into a valid allocation
    (total, minimum and maximum always hold), so the search never produces an invalid plan.
    Fitness is sum(score_i * log(1 + x_i)): more CCTVs help, but each extra one helps a bit less.
    """

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        rng = random.Random(SEED)
        gus = [district.gu for district in districts]
        scores = {district.gu: district.demand_score for district in districts}

        def decode(genes: list[float]) -> dict[str, int]:
            return self.apportion(dict(zip(gus, genes)), request)

        def fitness(genes: list[float]) -> float:
            return sum(scores[gu] * math.log1p(count) for gu, count in decode(genes).items())

        population = [[rng.random() for _ in gus] for _ in range(POPULATION_SIZE - 1)]
        population.append([scores[gu] for gu in gus])
        for _ in range(GENERATIONS):
            ranked = sorted(population, key=fitness, reverse=True)
            next_population = ranked[:ELITE_COUNT]
            while len(next_population) < POPULATION_SIZE:
                mother = max(rng.sample(ranked, 3), key=fitness)
                father = max(rng.sample(ranked, 3), key=fitness)
                child = [rng.choice(pair) for pair in zip(mother, father)]
                child = [
                    max(0.0, gene + rng.gauss(0, 0.2)) if rng.random() < MUTATION_RATE else gene
                    for gene in child
                ]
                next_population.append(child)
            population = next_population
        return decode(max(population, key=fitness))
