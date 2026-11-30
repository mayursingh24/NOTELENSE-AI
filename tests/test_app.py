import unittest
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app, build_local_study_material


class StudyMaterialFallbackTests(unittest.TestCase):
    def test_fallback_contains_expected_sections(self):
        notes = "Photosynthesis is the process by which plants make food using sunlight."
        result = build_local_study_material(notes)

        self.assertIn("## Summary", result)
        self.assertIn("## Important Key Points", result)
        self.assertIn("Photosynthesis", result)

    def test_aktu_exam_mode_fallback(self):
        notes = "Operating systems manage CPU scheduling, memory management, and deadlock prevention."
        result = build_local_study_material(notes, mode="aktu")

        self.assertIn("Section A: 2-Mark", result)
        self.assertIn("Section B: 7-Mark", result)
        self.assertIn("Section C: 10-Mark", result)
        self.assertIn("Predicted Exam Topics", result)


class RouteTests(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_home_page_renders_marketing_showcase(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"NoteLense", response.data)
        self.assertIn(b"/studio", response.data)

    def test_studio_page_renders_successfully(self):
        response = self.client.get("/studio")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Study Cockpit', response.data)
        self.assertIn(b'Analyze With Gemini', response.data)
        self.assertIn(b'id="uploadForm"', response.data)

    def test_logged_in_user_redirects_from_home_to_studio(self):
        with self.client.session_transaction() as sess:
            sess["user_id"] = 1
        response = self.client.get("/")
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.location.endswith("/studio"))

    def test_login_page_renders_when_database_is_unavailable(self):
        response = self.client.get("/login")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Login To NoteLense", response.data)

    def test_analyze_requires_login(self):
        response = self.client.post("/analyze")

        self.assertEqual(response.status_code, 401)
        self.assertIn(b"Please login or signup", response.data)

    def test_ask_pdf_requires_login(self):
        response = self.client.post("/ask_pdf")

        self.assertEqual(response.status_code, 302)  # redirects to login

    def test_voice_tutor_requires_login(self):
        response = self.client.post("/voice_tutor")

        self.assertEqual(response.status_code, 302)  # redirects to login

    def test_healthz_endpoint(self):
        response = self.client.get("/healthz")

        self.assertEqual(response.status_code, 200)
        json_data = response.get_json()
        self.assertEqual(json_data["status"], "healthy")
        self.assertEqual(json_data["service"], "NoteLense-AI")


if __name__ == "__main__":
    unittest.main()
