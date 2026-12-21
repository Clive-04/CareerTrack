import unittest
from unittest.mock import patch

from fastapi import HTTPException

from app.routers import resume


class RemoveAfterCommitTest(unittest.TestCase):
    def test_storage_failure_after_save_is_logged_not_raised(self):
        for failure in (OSError("disk"), HTTPException(503, "Storage unavailable")):
            with self.subTest(failure=type(failure).__name__):
                with patch.object(resume, "remove_file", side_effect=failure):
                    with self.assertLogs(resume.logger, level="WARNING") as logs:
                        resume.remove_after_commit("0" * 32 + ".pdf")
                self.assertEqual(len(logs.records), 1)


if __name__ == "__main__":
    unittest.main()
