import requests
from pathlib import Path
base = "http://127.0.0.1:8000"
tests = [("synthetic_normal.dcm", 200, "WARN"), ("synthetic_low_resolution.dcm", 200, "FAIL"), ("synthetic_low_quality.dcm", 400, None)]
passed = 0
for name, code, status in tests:
    try:
        with open(Path("test_data") / name, "rb") as f:
            r = requests.post(base + "/api/dicom/process", files={"file": ("study.dcm", f)}, timeout=60)
        assert r.status_code == code, r.text
        if code == 200:
            q = r.json()["quality"]
            assert q["status"] == status
            assert q["processing_allowed"] == (status != "FAIL")
            print("Quality:", q["status"], q["quality_score"])
        else:
            assert "intensity variation" in r.json()["detail"].lower()
        passed += 1
        print(name, "PASSED")
    except Exception as e:
        print(name, "FAILED", str(e))
print("Total Tests:", len(tests))
print("Passed:", passed)
print("Failed:", len(tests) - passed)
raise SystemExit(0 if passed == len(tests) else 1)
