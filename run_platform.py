from pathlib import Path
import os
import uvicorn

if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    print("DataFlux AI - open http://127.0.0.1:8000 when the server is ready.")
    uvicorn.run("backend.server.app:app", host="127.0.0.1", port=8000)
