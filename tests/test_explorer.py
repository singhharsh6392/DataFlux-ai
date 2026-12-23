import unittest
from tempfile import TemporaryDirectory
from unittest.mock import patch

import pandas as pd
from backend.server import app
from backend.ingestion.connectors import DatasetIngestionManager


class ExplorerTests(unittest.TestCase):
    def test_preview(self):
        frame = pd.DataFrame({'value': [None] + list(range(10000))})
        with patch.object(app.ingestion_mgr, 'get_dataset', return_value=frame):
            result = app.explore('preview')
        self.assertEqual(result['total'], 10001)
        self.assertEqual(len(result['rows']), 10000)
        self.assertEqual(result['numeric'], ['value'])
        self.assertIsNone(result['rows'][0][0])

    def test_duplicate_upload(self):
        with TemporaryDirectory() as folder:
            manager = DatasetIngestionManager(folder)
            manager.ingest_file('demo.csv', b'amount\n1')
            result = manager.ingest_file('demo.csv', b'amount\n2')
            self.assertEqual(result['name'], 'demo_2')
            self.assertEqual(manager.get_dataset('demo').iloc[0, 0], 1)
