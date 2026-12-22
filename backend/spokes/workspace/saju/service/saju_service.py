from datetime import date, datetime, time, timedelta

from lunar_python import Solar


SAJU_ELEMENTS = {
    "甲乙": ("목(木)", "전통 사주에서 목은 성장과 새로운 시작을 상징합니다."),
    "丙丁": ("화(火)", "전통 사주에서 화는 표현과 활력을 상징합니다."),
    "戊己": ("토(土)", "전통 사주에서 토는 안정과 조화를 상징합니다."),
    "庚辛": ("금(金)", "전통 사주에서 금은 결단과 질서를 상징합니다."),
    "壬癸": ("수(水)", "전통 사주에서 수는 유연함과 통찰을 상징합니다."),
}


def calculate_saju(birth: date, clock: time) -> dict[str, dict[str, str] | str]:
    # The library calculates solar terms in UTC+8. Keep the birth hour in KST.
    local = datetime.combine(birth, clock)
    calendar_time = local - timedelta(hours=1)
    calendar = Solar.fromYmdHms(
        calendar_time.year, calendar_time.month, calendar_time.day,
        calendar_time.hour, calendar_time.minute, calendar_time.second,
    ).getLunar().getEightChar()
    local_pillars = Solar.fromYmdHms(
        birth.year, birth.month, birth.day, clock.hour, clock.minute, clock.second,
    ).getLunar().getEightChar()
    day = local_pillars.getDay()
    element, interpretation = next(
        reading for stems, reading in SAJU_ELEMENTS.items() if day[0] in stems
    )
    return {
        "pillars": {
            "year": calendar.getYear(),
            "month": calendar.getMonth(),
            "day": day,
            "hour": local_pillars.getTime(),
        },
        "element": element,
        "interpretation": interpretation,
    }
