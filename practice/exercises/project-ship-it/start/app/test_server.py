import unittest

from server import answer


class TestAnswer(unittest.TestCase):
    def test_shows_the_version(self):
        self.assertIn("version 7", answer("7", b"key"))

    def test_never_shows_the_key(self):
        self.assertNotIn("key", answer("7", b"key"))
