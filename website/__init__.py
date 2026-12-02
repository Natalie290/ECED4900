from flask import Flask, current_app


def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = 'rttyioavhowbqvcqwerfc'

    from .views import views

    app.register_blueprint(views, url_prefix='/')

    return app