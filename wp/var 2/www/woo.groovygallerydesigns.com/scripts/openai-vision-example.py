import os
from typing import Optional
from openai import Client
from dotenv import load_dotenv
import requests
import base64
from io import BytesIO

# Load environment variables
load_dotenv('.env.local')

# Initialize OpenAI client with error handling
api_key = os.getenv('OPENAI_API_KEY')  # Using approved environment variable
if not api_key:
    raise ValueError("OpenAI API key not found in environment variables")

client = Client(api_key=api_key)

def get_image_base64(image_url: str) -> Optional[str]:
    """
    Download an image from URL and convert it to base64
    
    Args:
        image_url: URL of the image to download
        
    Returns:
        str: Base64 encoded image or None if error occurs
    """
    try:
        response = requests.get(image_url, timeout=10)  # Add 10 second timeout
        response.raise_for_status()
        image_data = BytesIO(response.content)
        return f"data:image/jpeg;base64,{base64.b64encode(image_data.getvalue()).decode('utf-8')}"
    except Exception as e:
        print(f"Error downloading image: {str(e)}")
        return None

def analyze_image(image_url: str, max_tokens: int = 500) -> Optional[str]:
    """
    Analyze an image using OpenAI's Vision API
    
    Args:
        image_url: URL of the image to analyze
        max_tokens: Maximum number of tokens for the response
        
    Returns:
        str: Analysis result or None if error occurs
    """
    try:
        # Convert image URL to base64
        base64_image = get_image_base64(image_url)
        if not base64_image:
            return "Error: Could not process image URL"

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": """Create a detailed product description for this festival/rave clothing item. Include:
                            1. SEO-optimized title (under 125 characters)
                            2. Comprehensive features and benefits
                            3. Material and care instructions
                            4. Available sizes and fitting information
                            5. Styling suggestions
                            6. Target audience and ideal use cases
                            7. Any unique selling points or special offers"""
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": base64_image,
                                "detail": "high"  # Options: "low", "high", "auto"
                            }
                        }
                    ]
                }
            ],
            max_tokens=max_tokens,
            temperature=0.7,  # Add some creativity but maintain consistency
            timeout=30  # 30 second timeout
        )
        return response.choices[0].message.content
    except TimeoutError:
        return "Error: Request timed out. Please try again."
    except Exception as e:
        return f"Error analyzing image: {str(e)}"

def main() -> None:
    # Test image URL - using a direct image URL from a reliable source
    image_url = "https://woo.groovygallerydesigns.com/wp-content/uploads/2024/12/17452460002772488829_2048__61890.1728810921.1280.1280.jpg"
    
    print("Analyzing festival/rave clothing image...")
    analysis = analyze_image(image_url)
    print("\nAnalysis Results:")
    print("-" * 50)
    print(analysis)

if __name__ == "__main__":
    main()
