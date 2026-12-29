# python-api

A Flask app. It needs `requirements.txt` and starts with `flask run --host=0.0.0.0 --port=8000`. It keeps the number of visits in the folder that `DATA_DIR` names.

Things to try:

- Write a `Dockerfile` for `python:3.14-alpine`.
- Keep the visits when the container is replaced.
- Run three copies on one volume. What happens to the number?
- Make the image as small as you can.
