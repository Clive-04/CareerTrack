import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

from pydantic import ValidationError

from app.routers.resume import to_response
from app.schemas.application import ApplicationUpdate
from app.schemas.interview import InterviewUpdate
from app.schemas.resume import ResumeUpdate
from app.schemas.skill import SkillUpdate


class NullUpdateTest(unittest.TestCase):
    def test_null_is_rejected_for_required_columns(self):
        cases = [
            (ResumeUpdate, {}, ["name", "target_role", "skills", "notes", "is_default"]),
            (ApplicationUpdate, {}, ["status"]),
            (InterviewUpdate, {}, ["scheduled_at", "type", "status"]),
            (SkillUpdate, {"name": "Python"}, ["category", "proficiency", "years_experience", "notes"]),
        ]
        for schema, base, fields in cases:
            for field in fields:
                with self.subTest(schema=schema.__name__, field=field):
                    with self.assertRaises(ValidationError):
                        schema.model_validate({**base, field: None})

    def test_null_still_clears_optional_columns(self):
        self.assertIsNone(ApplicationUpdate.model_validate({"notes": None}).notes)
        self.assertIsNone(InterviewUpdate.model_validate({"meeting_url": None}).meeting_url)

    def test_leaving_fields_out_still_works(self):
        self.assertEqual(ResumeUpdate.model_validate({"name": "New"}).model_dump(exclude_unset=True), {"name": "New"})

    def test_stored_null_skills_read_as_empty_list(self):
        now = datetime.now(timezone.utc)
        resume = SimpleNamespace(
            id=uuid4(), name="R", target_role="", file_name="r.pdf", file_path="", parsed_text=None,
            skills_json="null", notes="", is_default=False, created_at=now, updated_at=now,
        )
        self.assertEqual(to_response(resume).skills, [])


if __name__ == "__main__":
    unittest.main()
