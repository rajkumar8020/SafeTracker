from flask import Flask, render_template, request, redirect, jsonify, session
from pymongo import MongoClient
from twilio.rest import Client
from bson.objectid import ObjectId
import re
import requests
import random
import time

app = Flask(__name__)
app.secret_key = "safewalk_secret"

# ── MONGODB ──────────────────────────────────────────
client = MongoClient(
    "mongodb+srv://safewalkuser:safewalk123@safewalkuser.wpiuukd.mongodb.net/safewalk?retryWrites=true&w=majority"
)
db             = client["safewalk"]
users          = db["users"]
routes         = db["routes"]
contacts       = db["contacts"]
danger_reports = db["danger_reports"]

# ── TWILIO ───────────────────────────────────────────
account_sid   = "AC18c331a2948f923e5ce86facbe7848f1"
auth_token    = "875cb27ef88adac9dbcd1f25d975d40a"
twilio_number = "+16613740881"
twilio_client = Client(account_sid, auth_token)

# ── WEATHER ──────────────────────────────────────────
WEATHER_API_KEY = "8ad5645291d2a5816da3a8cb9d636932"

# ── OTP HELPERS ──────────────────────────────────────
def generate_otp():
    return str(random.randint(100000, 999999))

def send_otp_sms(phone, otp):
    if not phone.startswith("+"):
        phone = "+91" + phone
    try:
        twilio_client.messages.create(
            body=f"SafeWalk OTP: {otp}\nValid for 10 minutes. Do not share this with anyone.",
            from_=twilio_number,
            to=phone
        )
        return True
    except Exception as e:
        print("Twilio OTP error:", e)
        return False

def mask_phone(phone):
    if len(phone) >= 10:
        return phone[:-7] + "XXXXX" + phone[-2:]
    return phone

# ═══════════════════════════════════════════════════════
#  ROUTES
# ═══════════════════════════════════════════════════════

@app.route("/")
def index():
    return render_template("index.html")

# ── AUTH ─────────────────────────────────────────────

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form["username"]
        password = request.form["password"]
        user = users.find_one({"username": username, "password": password})
        if user:
            session["user"] = username
            return redirect("/dashboard")
        return render_template("login.html", error="Invalid username or password")
    success_msg = request.args.get("success", "")
    return render_template("login.html", success=success_msg)

@app.route("/register", methods=["GET"])
def register():
    return render_template("register.html")

@app.route("/logout")
def logout():
    session.pop("user", None)
    return redirect("/login")

# ── REGISTER OTP ─────────────────────────────────────

@app.route("/send-register-otp", methods=["POST"])
def send_register_otp():
    data     = request.get_json()
    username = data.get("username", "").strip()
    email    = data.get("email", "").strip()
    phone    = data.get("phone", "").strip()
    password = data.get("password", "")

    if not re.match(r'^[\w\.-]+@[\w\.-]+\.\w+$', email):
        return jsonify({"error": "Invalid email format"}), 400
    if not re.match(r'^(?=.*[A-Z])(?=.*[0-9]).{6,}$', password):
        return jsonify({"error": "Weak password"}), 400
    if users.find_one({"username": username}):
        return jsonify({"error": "Username already exists"}), 400
    if users.find_one({"phone": phone}):
        return jsonify({"error": "Phone number already registered"}), 400

    otp = generate_otp()
    if not send_otp_sms(phone, otp):
        return jsonify({"error": "Failed to send OTP. Check phone number."}), 500

    session["reg_pending"] = {
        "username": username,
        "email":    email,
        "phone":    phone,
        "password": password,
        "otp":      otp,
        "expires":  time.time() + 600
    }
    return jsonify({"status": "sent"})

@app.route("/verify-register-otp", methods=["POST"])
def verify_register_otp():
    data    = request.get_json()
    entered = data.get("otp", "").strip()
    pending = session.get("reg_pending")

    if not pending:
        return jsonify({"error": "Session expired. Please start again."}), 400
    if time.time() > pending["expires"]:
        session.pop("reg_pending", None)
        return jsonify({"error": "OTP expired. Please request a new one."}), 400
    if entered != pending["otp"]:
        return jsonify({"error": "Incorrect OTP. Try again."}), 400

    users.insert_one({
        "username": pending["username"],
        "email":    pending["email"],
        "phone":    pending["phone"],
        "password": pending["password"]
    })
    session.pop("reg_pending", None)
    return jsonify({"status": "ok"})

@app.route("/resend-register-otp", methods=["POST"])
def resend_register_otp():
    pending = session.get("reg_pending")
    if not pending:
        return jsonify({"error": "Session expired."}), 400

    otp = generate_otp()
    pending["otp"]     = otp
    pending["expires"] = time.time() + 600
    session["reg_pending"] = pending

    if not send_otp_sms(pending["phone"], otp):
        return jsonify({"error": "Failed to resend OTP."}), 500
    return jsonify({"status": "sent"})

# ── FORGOT PASSWORD OTP ──────────────────────────────

@app.route("/forgot-password")
def forgot_password():
    return render_template("forgot.html")

@app.route("/send-forgot-otp", methods=["POST"])
def send_forgot_otp():
    data     = request.get_json()
    username = data.get("username", "").strip()

    user = users.find_one({"username": username})
    if not user:
        return jsonify({"error": "No account found with that username."}), 404

    phone = user.get("phone", "")
    if not phone:
        return jsonify({"error": "No phone number on this account."}), 400

    otp = generate_otp()
    if not send_otp_sms(phone, otp):
        return jsonify({"error": "Failed to send OTP. Try again later."}), 500

    session["fp_pending"] = {
        "username": username,
        "phone":    phone,
        "otp":      otp,
        "verified": False,
        "expires":  time.time() + 600
    }
    return jsonify({"status": "sent", "phone_masked": mask_phone(phone)})

@app.route("/verify-forgot-otp", methods=["POST"])
def verify_forgot_otp():
    data    = request.get_json()
    entered = data.get("otp", "").strip()
    pending = session.get("fp_pending")

    if not pending:
        return jsonify({"error": "Session expired. Start over."}), 400
    if time.time() > pending["expires"]:
        session.pop("fp_pending", None)
        return jsonify({"error": "OTP expired. Request a new one."}), 400
    if entered != pending["otp"]:
        return jsonify({"error": "Incorrect OTP. Try again."}), 400

    pending["verified"] = True
    session["fp_pending"] = pending
    return jsonify({"status": "ok"})

@app.route("/resend-forgot-otp", methods=["POST"])
def resend_forgot_otp():
    pending = session.get("fp_pending")
    if not pending:
        return jsonify({"error": "Session expired."}), 400

    otp = generate_otp()
    pending["otp"]      = otp
    pending["expires"]  = time.time() + 600
    pending["verified"] = False
    session["fp_pending"] = pending

    if not send_otp_sms(pending["phone"], otp):
        return jsonify({"error": "Failed to resend OTP."}), 500
    return jsonify({"status": "sent"})

@app.route("/reset-password", methods=["POST"])
def reset_password():
    data    = request.get_json()
    new_pwd = data.get("password", "")
    pending = session.get("fp_pending")

    if not pending or not pending.get("verified"):
        return jsonify({"error": "OTP not verified. Start over."}), 400
    if not re.match(r'^(?=.*[A-Z])(?=.*[0-9]).{6,}$', new_pwd):
        return jsonify({"error": "Password too weak."}), 400

    users.update_one(
        {"username": pending["username"]},
        {"$set": {"password": new_pwd}}
    )
    session.pop("fp_pending", None)
    return jsonify({"status": "ok"})

# ── DASHBOARD ────────────────────────────────────────

@app.route("/dashboard")
def dashboard():
    if "user" not in session:
        return redirect("/login")
    return render_template("dashboard.html")

# ── WEATHER ──────────────────────────────────────────

@app.route("/get-weather")
def get_weather():
    lat = request.args.get("lat")
    lon = request.args.get("lon")
    if not lat or not lon:
        return jsonify({"error": "Missing coordinates"}), 400

    url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={WEATHER_API_KEY}&units=metric"
    try:
        response = requests.get(url).json()
        if response.get("cod") != 200:
            return jsonify({"error": "API Error"}), 400

        condition = response["weather"][0]["main"]
        temp      = response["main"]["temp"]
        risky     = ["Thunderstorm", "Snow", "Tornado", "Squall", "Dust", "Smoke"]
        is_safe   = condition not in risky
        msg       = "Weather is clear for walking." if is_safe else f"⚠ Caution: {condition} detected."

        return jsonify({"temp": temp, "condition": condition, "message": msg, "is_safe": is_safe})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── WALK & ROUTE ─────────────────────────────────────

@app.route("/walk")
def walk():
    if "user" not in session:
        return redirect("/login")
    return render_template("walk.html")

@app.route("/route")
def route():
    if "user" not in session:
        return redirect("/login")
    return render_template("route.html")

@app.route("/save-route", methods=["POST"])
def save_route():
    routes.insert_one({
        "user":  session["user"],
        "start": request.form["start"],
        "end":   request.form["end"]
    })
    return redirect("/history")

@app.route("/history")
def history():
    if "user" not in session:
        return redirect("/login")
    history_data = routes.find({"user": session["user"]})
    return render_template("history.html", history=history_data)

# ── CONTACTS ─────────────────────────────────────────

@app.route("/contacts")
def contacts_page():
    if "user" not in session:
        return redirect("/login")
    all_contacts = contacts.find({"user": session["user"]})
    return render_template("contacts.html", contacts=all_contacts)

@app.route("/save-contact", methods=["POST"])
def save_contact():
    contacts.insert_one({
        "user":  session["user"],
        "name":  request.form["name"],
        "phone": request.form["phone"]
    })
    return redirect("/contacts")

@app.route("/delete-contact/<id>")
def delete_contact(id):
    contacts.delete_one({"_id": ObjectId(id)})
    return redirect("/contacts")

@app.route("/edit-contact/<id>", methods=["GET", "POST"])
def edit_contact(id):
    contact = contacts.find_one({"_id": ObjectId(id)})
    if request.method == "POST":
        contacts.update_one(
            {"_id": ObjectId(id)},
            {"$set": {"name": request.form["name"], "phone": request.form["phone"]}}
        )
        return redirect("/contacts")
    return render_template("edit_contact.html", contact=contact)

# ── SOS ──────────────────────────────────────────────

@app.route("/send-sos", methods=["POST"])
def send_sos():
    data = request.get_json()
    lat  = data["lat"]
    lon  = data["lon"]
    link = f"https://maps.google.com/?q={lat},{lon}"

    message = f"""🚨 EMERGENCY ALERT

Your contact triggered SafeWalk SOS.

Live Location:
{link}

⚠ Location will update every 60 seconds."""

    all_contacts = contacts.find({"user": session.get("user")})
    for contact in all_contacts:
        phone = contact["phone"]
        if not phone.startswith("+"):
            phone = "+91" + phone
        try:
            twilio_client.messages.create(body=message, from_=twilio_number, to=phone)
            twilio_client.calls.create(
                twiml='<Response><Say>Emergency alert. Your contact is in danger. Please check your messages immediately.</Say></Response>',
                from_=twilio_number,
                to=phone
            )
        except Exception as e:
            print("Twilio SOS error:", e)

    return jsonify({"status": "SOS sent"})

# ── DANGER REPORTS ───────────────────────────────────

@app.route("/report-danger", methods=["POST"])
def report_danger():
    data = request.get_json()
    danger_reports.insert_one({
        "lat":  float(data["lat"]),
        "lon":  float(data["lon"]),
        "type": data.get("type", "unknown"),
        "user": session.get("user", "anonymous")
    })
    return jsonify({"status": "saved"})

@app.route("/get-reports")
def get_reports():
    reports = list(danger_reports.find({}, {"_id": 0}))
    return jsonify(reports)

# ── OTHER PAGES ──────────────────────────────────────

@app.route("/how_it_works")
def how_it_works():
    if "user" not in session:
        return redirect("/login")
    return render_template("how_it_works.html")

@app.route("/voice-sos")
def voice_sos():
    if "user" not in session:
        return redirect("/login")
    return render_template("voice_sos.html")

# ─────────────────────────────────────────────────────

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True, use_reloader=False)