
import urllib.request
import json

url = "http://127.0.0.1:8001/staff-api/login"
data = json.dumps({"phone_number": "08991100000", "pin": "1111"}).encode('utf-8')
req = urllib.request.Request(url, data=data, content_type='application/json', headers={'Content-Type': 'application/json'})

try:
    with urllib.request.urlopen(req) as response:
        res_data = response.read()
        print(f"Status: {response.status}")
        print(f"Response: {res_data.decode('utf-8')}")
except Exception as e:
    print(f"Error: {e}")
