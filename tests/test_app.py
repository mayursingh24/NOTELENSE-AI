import unittest
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import (
    app,
    build_local_study_material,
    clean_extracted_text,
    extract_quiz_letter,
    format_gemini_error,
    generate_interactive_study_data,
    generate_with_gemini_fallback,
    get_safe_redirect_target,
)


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
        self.assertNotIn("92%", result)

    def test_interactive_study_data_parses_real_notes_without_fake_trivia(self):
        notes = "Binary Search: Splits a sorted array in half each step to locate targets in O(log n) time."
        result_md = build_local_study_material(notes)
        kit = generate_interactive_study_data(notes, result_md, "algorithms.pdf")

        self.assertTrue(len(kit["flashcards"]) >= 1)
        self.assertTrue(len(kit["quiz"]) >= 1)
        quiz_text = " ".join(q["question"] for q in kit["quiz"])
        self.assertNotIn("NoteLense study framework", quiz_text)
        preds_text = " ".join(p["frequency"] + p["probability"] for p in kit["aktu"]["predicted_topics"])
        self.assertNotIn("Asked in 3 previous", preds_text)
        self.assertNotIn("94%", preds_text)

    def test_clean_extracted_text_and_detailed_study_kit(self):
        raw = "Page   1\n\nQuantim mechanics   governs  atomic\ufb01les  and\u00a0energy.\n\n\n"
        cleaned = clean_extracted_text(raw)
        self.assertIn("files", cleaned)
        self.assertNotIn("\u00a0", cleaned)

        notes = (
            "Nuclear Fission: Heavy nucleus splits into lighter nuclei releasing binding energy.\n"
            "Quantum Tunneling: Particles pass through potential barriers despite classical energy limits."
        )
        result_md = build_local_study_material(notes, mode="aktu")
        kit = generate_interactive_study_data(notes, result_md, "physics.pdf")

        self.assertNotIn("external archival indexes", result_md.lower())
        self.assertNotIn("omitted from the syllabus", result_md.lower())

        sec_b = kit["aktu"]["section_b_7m"]
        sec_c = kit["aktu"]["section_c_10m"]
        self.assertTrue(len(sec_b) >= 1)
        self.assertTrue(len(sec_c) >= 1)
        self.assertTrue(bool(sec_b[0].get("answer", "").strip()))
        self.assertTrue(bool(sec_c[0].get("answer", "").strip()))
        self.assertTrue(bool(sec_b[0].get("diagram", "").strip()))
        self.assertTrue(bool(sec_c[0].get("diagram", "").strip()))

        quiz_payload = " ".join(
            " ".join(q["options"]) + " " + q["explanation"] for q in kit["quiz"]
        ).lower()
        self.assertNotIn("external archival indexes", quiz_payload)
        self.assertNotIn("omitted from the syllabus", quiz_payload)

    def test_page_marker_not_leaked_and_503_failover(self):
        notes = "Unit 5: Security Policies\n--- [Page 3] ---\nQues 1. Explain intellectual property rights in India."
        result = build_local_study_material(notes)
        self.assertNotIn("--- [Page 3] ---", result)
        self.assertIn("temporarily busy", format_gemini_error("503 UNAVAILABLE: high demand").lower())

        class _Resp:
            def __init__(self, text):
                self.text = text

        class _FakeModels:
            def __init__(self):
                self.calls = []

            def generate_content(self, model, contents, config=None):
                self.calls.append(model)
                if len(self.calls) == 1:
                    raise RuntimeError("503 UNAVAILABLE")
                return _Resp("Recovered summary")

        class _FakeClient:
            def __init__(self):
                self.models = _FakeModels()

        resp, used_model = generate_with_gemini_fallback(_FakeClient(), "prompt", primary_model="gemini-flash-lite-latest")
        self.assertEqual(resp.text, "Recovered summary")
        self.assertTrue(bool(used_model))

    def test_safe_redirect_and_quiz_letter_normalization(self):
        with app.test_request_context():
            self.assertEqual(get_safe_redirect_target("/history"), "/history")
            self.assertEqual(get_safe_redirect_target("https://evil.com"), "/studio")
            self.assertEqual(get_safe_redirect_target("//evil.com"), "/studio")

        self.assertEqual(extract_quiz_letter("a) Force"), "A")
        self.assertEqual(extract_quiz_letter("Option C: Entropy"), "C")
        self.assertEqual(extract_quiz_letter("B"), "B")


class RouteTests(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_home_page_renders_marketing_showcase(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"NoteLense", response.data)
        self.assertIn(b"/studio", response.data)
        self.assertNotIn(b"Join thousands of students", response.data)
        self.assertNotIn(b"94% Probability", response.data)
        self.assertNotIn(b"load_workspace", response.data)

    def test_studio_page_renders_successfully(self):
        response = self.client.get("/studio")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Study Cockpit', response.data)
        self.assertIn(b'Analyze with Gemini', response.data)
        self.assertIn(b'id="uploadForm"', response.data)
        self.assertIn(b'id="mobileMenuToggle"', response.data)
        self.assertIn(b'id="voiceAskForm"', response.data)

    def test_logged_in_user_redirects_from_home_to_studio(self):
        with self.client.session_transaction() as sess:
            sess["user_id"] = 1
        response = self.client.get("/")
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.location.endswith("/studio"))

    def test_login_page_renders_when_database_is_unavailable(self):
        response = self.client.get("/login")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Log in to NoteLense", response.data)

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
