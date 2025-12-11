import requests
import os

url = "http://localhost:8001/api/upload"
file_path = r"c:\Users\PrashanthKumar\Desktop\PO\data\Invoice\img\005.jpg"

if not os.path.exists(file_path):
    print(f"Error: File not found at {file_path}")
    exit(1)

try:
    with open(file_path, 'rb') as f:
        files = {'file': f}
        print(f"Sending {file_path} to {url}...")
        response = requests.post(url, files=files)
        
    print(f"Status Code: {response.status_code}")
    if response.status_code == 200:
        print("Response JSON:")
        print(response.json())
    else:
        print("Error Response:")
        print(response.text)

except Exception as e:
    print(f"An error occurred: {e}")
