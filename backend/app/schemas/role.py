from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator


class RoleCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=255)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Role name must contain at least 2 characters.")

        return value

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip() or None


class RoleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def validate_update(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")

        if "name" in self.model_fields_set:
            if self.name is None or len(self.name.strip()) < 2:
                raise ValueError("Role name must contain at least 2 characters.")

            self.name = self.name.strip()

        if self.description is not None:
            self.description = self.description.strip() or None

        return self


class RoleResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    is_system: bool
