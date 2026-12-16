from math import isfinite


class TitanicModel:
    def __init__(
        self,
        passenger_id,
        survived,
        pclass,
        name,
        gender,
        age,
        sib_sp,
        parch,
        ticket,
        fare,
        cabin,
        embarked,
    ):
        self.passenger_id = passenger_id
        self.survived = survived
        self.pclass = pclass
        self.name = name
        self.gender = gender
        self.age = age
        self.sib_sp = sib_sp
        self.parch = parch
        self.ticket = ticket
        self.fare = fare
        self.cabin = cabin
        self.embarked = embarked

    @classmethod
    def from_row(cls, row: dict[str, str]) -> "TitanicModel":
        return cls(
            passenger_id=row["PassengerId"],
            survived=row.get("Survived"),
            pclass=row["Pclass"],
            name=row["Name"],
            gender=row["Sex"],
            age=row["Age"],
            sib_sp=row["SibSp"],
            parch=row["Parch"],
            ticket=row["Ticket"],
            fare=row["Fare"],
            cabin=row["Cabin"],
            embarked=row["Embarked"],
        )

    def to_features(self) -> dict[str, int | float]:
        return {
            "Gender": self.encode_gender(),
            "Title": self.encode_title(),
            "Embarked": self.encode_embarked(),
            "Pclass": int(self.pclass),
            "AgeGroup": self.encode_age(),
            "Fare": float(self.fare) if self.fare not in (None, "") else float("nan"),
        }

    def encode_gender(self) -> int:
        if self.gender == "male":
            return 1
        if self.gender == "female":
            return 2
        raise ValueError("Gender must be male or female.")

    def encode_embarked(self) -> int:
        codes = {None: 3, "": 3, "C": 1, "Q": 2, "S": 3}
        try:
            return codes[self.embarked]
        except KeyError as error:
            raise ValueError("Embarked must be C, Q, S, or missing.") from error

    def encode_fare(self) -> int:
        if self.fare is None or self.fare == "":
            return 0

        fare = float(self.fare)
        if not isfinite(fare) or fare < 0:
            raise ValueError("Fare must be finite and non-negative.")

        # Divide the training fare range (0 to 512.3292) into equal widths.
        if fare <= 170.7764:
            return 1
        if fare <= 341.5528:
            return 2
        return 3

    def encode_age(self) -> int:
        if self.age is None or self.age == "":
            return 0

        age = float(self.age)
        if not isfinite(age) or age < 0:
            raise ValueError("Age must be finite and non-negative.")

        if age < 13:
            return 1
        if age < 19:
            return 2
        if age < 40:
            return 3
        if age < 65:
            return 4
        return 5

    def encode_title(self) -> int:
        if not self.name:
            return 0

        _, comma, given_names = self.name.partition(",")
        title, period, _ = given_names.partition(".")
        if not comma or not period:
            return 0

        title_codes = {
            "Mr": 1,
            "Miss": 2, "Ms": 2, "Mlle": 2,
            "Mrs": 3, "Mme": 3,
            "Master": 4,
            "Rev": 5,
            "Dr": 6, "Capt": 6, "Col": 6, "Major": 6,
            "Don": 7, "Dona": 7, "Jonkheer": 7, "Lady": 7,
            "Sir": 7, "the Countess": 7,
        }
        return title_codes.get(title.strip(), 0)
