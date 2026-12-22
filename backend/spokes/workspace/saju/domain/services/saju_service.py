from datetime import date, datetime, time, timedelta

from lunar_python import Solar

from ..constants.saju_constants import SajuConstants
from ..entities.saju_entity import SajuEntity
from ..exceptions.saju_exception import SajuException
from ..vos.saju_vo import SajuVo


class SajuService:
    """양력 생년월일과 한국 시각으로 사주 네 기둥과 일간의 오행을 계산한다."""

    def calculate(self, birth: date, clock: time) -> SajuEntity:
        if clock.tzinfo is not None:
            raise SajuException("한국 현지 시각을 입력하세요.")
        try:
            return self._calculate(birth, clock)
        except OverflowError as error:
            raise SajuException("지원하지 않는 생년월일입니다.") from error

    @staticmethod
    def _calculate(birth: date, clock: time) -> SajuEntity:
        local = datetime.combine(birth, clock)
        calendar_time = local - timedelta(hours=SajuConstants.LIBRARY_OFFSET_HOURS)
        calendar = Solar.fromYmdHms(
            calendar_time.year, calendar_time.month, calendar_time.day,
            calendar_time.hour, calendar_time.minute, calendar_time.second,
        ).getLunar().getEightChar()
        local_pillars = Solar.fromYmdHms(
            birth.year, birth.month, birth.day, clock.hour, clock.minute, clock.second,
        ).getLunar().getEightChar()
        day = local_pillars.getDay()
        element, interpretation = next(
            reading for stems, reading in SajuConstants.ELEMENTS.items() if day[0] in stems
        )
        return SajuEntity(
            pillars=SajuVo(
                year=calendar.getYear(),
                month=calendar.getMonth(),
                day=day,
                hour=local_pillars.getTime(),
            ),
            element=element,
            interpretation=interpretation,
        )
