import os
import json
import ollama

# Folder containing images
FOLDER = r"C:\Users\Naveen Kumar\green\ffmpeg\frames"

# Output JSON
OUTPUT_JSON = r"C:\Users\Naveen Kumar\green\ffmpeg\results.json"

# Connect to Ollama
client = ollama.Client()

print("Loading model...")

# Load model once
client.chat(
    model="qwen2.5vl:3b",
    keep_alive="24h",
    messages=[
        {
            "role": "user",
            "content": "ready"
        }
    ]
)

print("Model loaded.\n")

results = []

# Load previous results if file exists
if os.path.exists(OUTPUT_JSON):
    try:
        with open(OUTPUT_JSON, "r", encoding="utf-8") as f:
            results = json.load(f)
    except:
        results = []

# Process images
for file in sorted(os.listdir(FOLDER)):

    if not file.lower().endswith(".jpg"):
        continue

    image_path = os.path.join(FOLDER, file)

    print(f"Processing {file} ...")

    try:

        response = client.chat(
            model="qwen2.5vl:3b",
            keep_alive="24h",
            messages=[
                {
                    "role": "user",
                    "content": """
Return ONLY valid JSON.

{
    "scene":"",
    "objects":[],
    "people":0,
    "activity":"",
    "camera_angle":"",
    "text_on_screen":""
}
""",
                    "images": [image_path]
                }
            ]
        )

        raw_output = response["message"]["content"]

        print("Model Output:")
        print(raw_output)

        # Clean markdown code blocks if present
        cleaned_output = raw_output.strip()
        if cleaned_output.startswith("```"):
            nl_idx = cleaned_output.find("\n")
            if nl_idx != -1:
                last_idx = cleaned_output.rfind("```")
                if last_idx > nl_idx:
                    cleaned_output = cleaned_output[nl_idx:last_idx].strip()

        try:
            analysis = json.loads(cleaned_output)
        except Exception as parse_err:
            analysis = {
                "error": f"Invalid JSON: {str(parse_err)}",
                "raw_output": raw_output
            }

        # Check if this image was already processed and replace it, or append new
        existing_idx = -1
        for idx, item in enumerate(results):
            if item.get("image") == file:
                existing_idx = idx
                break
        
        new_result = {
            "image": file,
            "analysis": analysis
        }
        
        if existing_idx != -1:
            results[existing_idx] = new_result
        else:
            results.append(new_result)

        # Save after every image
        with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
            json.dump(
                results,
                f,
                indent=4,
                ensure_ascii=False
            )

        print(f"Finished {file}")
        print("-" * 50)

    except Exception as e:

        print(f"Error processing {file}")
        print(str(e))

print("\nAll images processed.")
print(f"Saved to: {OUTPUT_JSON}")