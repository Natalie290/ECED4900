import os

from website import create_app

config = os.getenv("FLASK_ENV", "development")
app = create_app()


if __name__ == "__main__":
    app.run(host='0.0.0.0', debug=True)



