
import pytest
from pydantic import ValidationError

from app.schemas.quote import QuoteAccept


def valid_payload():
    return {
        "starts_at": "2027-01-15T10:00:00+01:00",
        "ends_at": "2027-01-15T18:00:00+01:00",
        "guest_count": 100,
        "address_line": "Calle de Ejemplo, 123",
        "postal_code": "46001",
        "city": "Valencia",
        "province": "Valencia",
    }


def test_quote_accept_schema_accepts_valid_payload():
    payload = QuoteAccept(**valid_payload())

    assert payload.guest_count == 100
    assert payload.address_line == "Calle de Ejemplo, 123"
    assert payload.country == "ES"


def test_quote_accept_schema_rejects_missing_address():
    data = valid_payload()
    data.pop("address_line")

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


@pytest.mark.parametrize(
    "field",
    [
        "postal_code",
        "city",
        "province",
    ],
)
def test_quote_accept_schema_rejects_missing_required_address_fields(
    field,
):
    data = valid_payload()
    data.pop(field)

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


def test_quote_accept_schema_rejects_empty_address():
    data = valid_payload()
    data["address_line"] = "   "

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


def test_quote_accept_schema_rejects_zero_guest_count():
    data = valid_payload()
    data["guest_count"] = 0

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


def test_quote_accept_schema_rejects_negative_guest_count():
    data = valid_payload()
    data["guest_count"] = -10

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


def test_quote_accept_schema_rejects_invalid_date_range():
    data = valid_payload()
    data["starts_at"] = "2027-01-15T18:00:00+01:00"
    data["ends_at"] = "2027-01-15T10:00:00+01:00"

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


def test_quote_accept_schema_rejects_dates_without_timezone():
    data = valid_payload()
    data["starts_at"] = "2027-01-15T10:00:00"

    with pytest.raises(ValidationError):
        QuoteAccept(**data)


def test_quote_accept_schema_normalizes_address():
    data = valid_payload()
    data["address_line"] = "  Calle   de Ejemplo, 123  "
    data["city"] = "  Valencia  "

    payload = QuoteAccept(**data)

    assert payload.address_line == "Calle de Ejemplo, 123"
    assert payload.city == "Valencia"


def test_quote_accept_schema_normalizes_country():
    data = valid_payload()
    data["country"] = "es"

    payload = QuoteAccept(**data)

    assert payload.country == "ES"
