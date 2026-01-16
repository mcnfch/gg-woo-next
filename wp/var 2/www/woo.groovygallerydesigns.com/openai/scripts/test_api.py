#!/usr/bin/env python3
import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

def load_api_key():
    # Get the directory containing this script
    script_dir = Path(__file__).resolve().parent
    # Load .env from parent directory
    env_path = script_dir.parent / '.env'
    if not env_path.exists():
        print(f"Error: .env file not found at {env_path}")
        sys.exit(1)
    load_dotenv(env_path)
    
    api_key = os.getenv('OPENAI_API_KEY')
    if not api_key:
        print("Error: OPENAI_API_KEY not found in .env file")
        sys.exit(1)
    return api_key

def test_api():
    api_key = load_api_key()
    client = OpenAI(api_key=api_key)
    
    print("Testing OpenAI API connection...")
    try:
        # Try to make a simple API call
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "user", "content": "Say 'API test successful' if you can read this."}
            ],
            max_tokens=20
        )
        print("\nAPI Response:")
        print(response.choices[0].message.content)
        print("\nAPI test completed successfully!")
        
    except Exception as e:
        print("\nError testing API:")
        print(f"Type: {type(e).__name__}")
        print(f"Message: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    test_api()
