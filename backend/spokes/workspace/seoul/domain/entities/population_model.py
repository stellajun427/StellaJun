from pydantic import BaseModel, Field


class PopulationModel(BaseModel):
    gu: str = Field(min_length=1)
    household_count: int = Field(ge=0)
    population: int = Field(ge=0)
    male_population: int = Field(ge=0)
    female_population: int = Field(ge=0)
