#!/usr/bin/env python3
"""
Script to optimize product data in festival-rave-outfits.json using OpenAI Assistants.

This script:
1. Processes each product in the JSON file
2. Uses the Title Assistant to generate SEO-optimized titles based on the first image
3. Uses the Description Assistant to generate SEO-optimized descriptions
4. Uses the Alt Text Assistant to generate SEO-optimized alt text for all images
5. Updates the JSON file with the optimized data
"""

import os
import json
import time
import requests
import tempfile
import sys
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI
import logging
import datetime

# Configure logging with timestamp-based log file
current_time = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
log_dir = Path('/var/www/woo.groovygallerydesigns.com/testing/logs')
log_dir.mkdir(exist_ok=True)
timestamped_log_file = log_dir / f"product_optimization_{current_time}.log"

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("product_optimization.log"),
        logging.FileHandler(timestamped_log_file),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)
logger.info(f"Starting new optimization run at {current_time}")

# Load environment variables
env_path = Path('/var/www/woo.groovygallerydesigns.com/testing/.env')
load_dotenv(dotenv_path=env_path)

# OpenAI API credentials and assistant IDs
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
TITLE_ASSISTANT_ID = os.getenv('TITLE_ASSISTANT_ID')
DESCRIPTION_ASSISTANT_ID = os.getenv('DESCRIPTION_ASSISTANT_ID')
ALT_TEXT_ASSISTANT_ID = os.getenv('ALT_TEXT_ASSISTANT_ID')

# Run instructions to ensure vector database usage
RUN_INSTRUCTIONS = "Ensure you retrieve relevant keywords from the vector database before generating your response. Focus on festival and rave related terms."

# Default input and output file paths
DEFAULT_INPUT_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits.json'
DEFAULT_OUTPUT_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits-optimized.json'
DEFAULT_BACKUP_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits-backup.json'

# Parse command-line arguments if provided
if len(sys.argv) > 1:
    INPUT_FILE = sys.argv[1]
    logger.info(f"Using input file from command line: {INPUT_FILE}")
else:
    INPUT_FILE = DEFAULT_INPUT_FILE
    logger.info(f"Using default input file: {INPUT_FILE}")

if len(sys.argv) > 2:
    OUTPUT_FILE = sys.argv[2]
    logger.info(f"Using output file from command line: {OUTPUT_FILE}")
else:
    OUTPUT_FILE = DEFAULT_OUTPUT_FILE
    logger.info(f"Using default output file: {OUTPUT_FILE}")

# Set backup file based on input file
BACKUP_FILE = f"{INPUT_FILE.rsplit('.', 1)[0]}-backup.json"
logger.info(f"Using backup file: {BACKUP_FILE}")

# Initialize OpenAI client
client = OpenAI(api_key=OPENAI_API_KEY)

def create_thread():
    """Create a new thread for conversation with assistants"""
    return client.beta.threads.create()

def wait_for_run_completion(thread_id, run_id, timeout=300):
    """Wait for a run to complete, with timeout in seconds"""
    start_time = time.time()
    while True:
        run = client.beta.threads.runs.retrieve(
            thread_id=thread_id,
            run_id=run_id
        )
        
        if run.status == "completed":
            return run
        
        if run.status in ["failed", "cancelled", "expired"]:
            logger.error(f"Run failed with status: {run.status}")
            if hasattr(run, 'last_error'):
                logger.error(f"Error details: {run.last_error}")
            raise Exception(f"Run failed with status: {run.status}")
        
        # Check for timeout
        if time.time() - start_time > timeout:
            logger.error(f"Run timed out after {timeout} seconds")
            client.beta.threads.runs.cancel(
                thread_id=thread_id,
                run_id=run_id
            )
            raise Exception(f"Run timed out after {timeout} seconds")
        
        # Wait before checking again
        time.sleep(2)

def get_assistant_response(thread_id):
    """Get the latest assistant response from a thread"""
    messages = client.beta.threads.messages.list(
        thread_id=thread_id,
        order="desc",
        limit=1
    )
    
    if not messages.data:
        raise Exception("No messages found in thread")
    
    message = messages.data[0]
    if message.role != "assistant":
        raise Exception("Latest message is not from assistant")
    
    # Extract the text content
    if not message.content or not hasattr(message.content[0], 'text'):
        raise Exception("Message has no text content")
    
    return message.content[0].text.value

def extract_json_from_response(response_text):
    """Extract JSON object from assistant response text"""
    try:
        # First try to parse the entire response as JSON
        try:
            return json.loads(response_text)
        except json.JSONDecodeError:
            pass
            
        # Try to find JSON object in the response using regex
        import re
        # Look for patterns like {key:value} or {"key":"value"}
        json_match = re.search(r'({[\s\S]*})', response_text, re.DOTALL)
        if json_match:
            json_str = json_match.group(1)
            try:
                return json.loads(json_str)
            except json.JSONDecodeError:
                # If still can't parse, try to clean up the JSON string
                # Remove markdown formatting and extra characters
                cleaned_json = re.sub(r'[*_`]', '', json_str)
                try:
                    return json.loads(cleaned_json)
                except json.JSONDecodeError:
                    pass
        
        # If we can't find a valid JSON object, try to extract key information
        # Look for patterns like "seo_optimized_title": "Some Title"
        title_match = re.search(r'"?seo_optimized_title"?\s*:\s*"([^"]+)"', response_text)
        desc_match = re.search(r'"?seo_optimized_description"?\s*:\s*"([^"]+)"', response_text)
        alt_match = re.search(r'"?seo_optimized_Alt_tag"?\s*:\s*"([^"]+)"', response_text)
        
        result = {}
        if title_match:
            result["seo_optimized_title"] = title_match.group(1)
        if desc_match:
            result["seo_optimized_description"] = desc_match.group(1)
        if alt_match:
            result["seo_optimized_Alt_tag"] = alt_match.group(1)
            
        if result:
            return result
            
        # As a last resort, try to extract content from markdown formatting
        # Look for content between quotes or asterisks that might be the title/description
        content_match = re.search(r'["*]([^"*]+)["*]', response_text)
        if content_match:
            # Determine which type of content this might be based on context
            if "title" in response_text.lower():
                return {"seo_optimized_title": content_match.group(1)}
            elif "description" in response_text.lower():
                return {"seo_optimized_description": content_match.group(1)}
            elif "alt" in response_text.lower():
                return {"seo_optimized_Alt_tag": content_match.group(1)}
        
        logger.error(f"Could not find JSON in response: {response_text}")
        return None
    except Exception as e:
        logger.error(f"Failed to parse response: {e}")
        logger.error(f"Response text: {response_text}")
        return None

def download_image(image_url):
    """Download an image from a URL and save it to a temporary file"""
    try:
        logger.info(f"Downloading image from URL: {image_url}")
        response = requests.get(image_url, stream=True)
        response.raise_for_status()
        
        # Create a temporary file to store the image
        suffix = Path(image_url).suffix or '.jpg'
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
            for chunk in response.iter_content(chunk_size=8192):
                temp_file.write(chunk)
            
            return temp_file.name
    except Exception as e:
        logger.error(f"Error downloading image: {e}")
        return None

def upload_image_to_openai(image_path):
    """Upload an image to OpenAI and get the file ID"""
    try:
        logger.info(f"Uploading image to OpenAI: {image_path}")
        with open(image_path, "rb") as image_file:
            file = client.files.create(
                file=image_file,
                purpose="vision"
            )
        return file.id
    except Exception as e:
        logger.error(f"Error uploading image to OpenAI: {e}")
        return None
    finally:
        # Clean up the temporary file
        try:
            os.remove(image_path)
        except:
            pass

def log_assistant_response(product_id, assistant_type, response_text, parsed_result):
    """Log the raw assistant response and parsed result for debugging"""
    logger.info(f"===== RAW RESPONSE FROM {assistant_type.upper()} ASSISTANT FOR PRODUCT {product_id} =====")
    logger.info(response_text)
    logger.info(f"===== PARSED RESULT =====")
    logger.info(f"{parsed_result}")
    logger.info("=" * 80)
    
    # Also save to a separate file for easier inspection
    response_dir = Path('/var/www/woo.groovygallerydesigns.com/testing/logs/responses')
    response_dir.mkdir(exist_ok=True)
    
    filename = f"{current_time}_{product_id}_{assistant_type}.txt"
    with open(response_dir / filename, 'w', encoding='utf-8') as f:
        f.write(f"===== RAW RESPONSE =====\n")
        f.write(response_text)
        f.write(f"\n\n===== PARSED RESULT =====\n")
        f.write(str(parsed_result))

def create_slug(title):
    """Convert a title to a slug format (lowercase, spaces to hyphens, remove special chars)"""
    import re
    # Convert to lowercase
    slug = title.lower()
    
    # Replace spaces with hyphens
    slug = slug.replace(' ', '-')
    
    # Remove special characters
    slug = re.sub(r'[^a-z0-9-]', '', slug)
    
    # Replace multiple hyphens with a single hyphen
    slug = re.sub(r'-+', '-', slug)
    
    # Remove leading and trailing hyphens
    slug = slug.strip('-')
    
    return slug

def generate_optimized_title(image_url, product_id):
    """Generate SEO-optimized title using the Title Assistant"""
    logger.info(f"Generating optimized title for image: {image_url}")
    
    # Download the image
    image_path = download_image(image_url)
    if not image_path:
        logger.error("Failed to download image")
        return None
    
    # Upload the image to OpenAI
    file_id = upload_image_to_openai(image_path)
    if not file_id:
        logger.error("Failed to upload image to OpenAI")
        return None
    
    try:
        # Create a new thread
        thread = create_thread()
        
        # Add message with image file reference
        client.beta.threads.messages.create(
            thread_id=thread.id,
            role="user",
            content=[
                {
                    "type": "text",
                    "text": "Please analyze this image and generate an SEO-optimized title for a festival or rave product. IMPORTANT: Return only a JSON object in the following format: { \"seo_optimized_title\": \"YOUR TITLE HERE\" }. Do not include any other text or explanation in your response."
                },
                {
                    "type": "image_file",
                    "image_file": {
                        "file_id": file_id
                    }
                }
            ]
        )
        
        # Run the Title Assistant
        run = client.beta.threads.runs.create(
            thread_id=thread.id,
            assistant_id=TITLE_ASSISTANT_ID,
            instructions=RUN_INSTRUCTIONS
        )
        
        # Wait for completion
        wait_for_run_completion(thread.id, run.id)
        
        # Get the response
        response_text = get_assistant_response(thread.id)
        
        # Extract the title from the JSON response
        result = extract_json_from_response(response_text)
        
        # Log the raw response and parsed result
        log_assistant_response(product_id, "title", response_text, result)
        
        if result and "seo_optimized_title" in result:
            return result["seo_optimized_title"]
        else:
            logger.warning("Could not extract optimized title from response")
            return None
    except Exception as e:
        logger.error(f"Error generating optimized title: {e}")
        return None
    finally:
        # Clean up the file from OpenAI
        try:
            client.files.delete(file_id)
        except:
            pass

def generate_optimized_description(image_url, title, product_id):
    """Generate SEO-optimized descriptions using the Description Assistant"""
    logger.info(f"Generating optimized descriptions for title: {title}")
    
    # Download the image
    image_path = download_image(image_url)
    if not image_path:
        logger.error("Failed to download image")
        return None, None
    
    # Upload the image to OpenAI
    file_id = upload_image_to_openai(image_path)
    if not file_id:
        logger.error("Failed to upload image to OpenAI")
        return None, None
    
    try:
        # Create a new thread
        thread = create_thread()
        
        # Add message with title and image file reference
        client.beta.threads.messages.create(
            thread_id=thread.id,
            role="user",
            content=[
                {
                    "type": "text",
                    "text": f"Please analyze this image and generate TWO SEO-optimized descriptions for a festival or rave product. Original title: {title}. IMPORTANT: Return only a JSON object in the following format: {{ \"seo_optimized_short_description\": \"A SHORT 20-30 word description for meta tags\", \"seo_optimized_long_description\": \"A LONGER description with HTML paragraph tags, MAXIMUM 30 WORDS\" }}. Do not include any other text or explanation in your response."
                },
                {
                    "type": "image_file",
                    "image_file": {
                        "file_id": file_id
                    }
                }
            ]
        )
        
        # Run the Description Assistant
        run = client.beta.threads.runs.create(
            thread_id=thread.id,
            assistant_id=DESCRIPTION_ASSISTANT_ID,
            instructions=RUN_INSTRUCTIONS
        )
        
        # Wait for completion
        wait_for_run_completion(thread.id, run.id)
        
        # Get the response
        response_text = get_assistant_response(thread.id)
        
        # Extract the descriptions from the JSON response
        result = extract_json_from_response(response_text)
        
        # Log the raw response and parsed result
        log_assistant_response(product_id, "description", response_text, result)
        
        short_description = None
        long_description = None
        
        if result:
            if "seo_optimized_short_description" in result:
                short_description = result["seo_optimized_short_description"]
            if "seo_optimized_long_description" in result:
                long_description = result["seo_optimized_long_description"]
            
            if short_description and long_description:
                return short_description, long_description
            else:
                logger.warning("Could not extract both descriptions from response")
                return short_description, long_description
        else:
            logger.warning("Could not extract optimized descriptions from response")
            return None, None
    except Exception as e:
        logger.error(f"Error generating optimized descriptions: {e}")
        return None, None
    finally:
        # Clean up the file from OpenAI
        try:
            client.files.delete(file_id)
        except:
            pass

def generate_optimized_alt_text(image_url, title, short_description, product_id):
    """Generate SEO-optimized alt text using the Alt Text Assistant"""
    logger.info(f"Generating optimized alt text for image: {image_url}")
    
    # Download the image
    image_path = download_image(image_url)
    if not image_path:
        logger.error("Failed to download image")
        return None
    
    # Upload the image to OpenAI
    file_id = upload_image_to_openai(image_path)
    if not file_id:
        logger.error("Failed to upload image to OpenAI")
        return None
    
    try:
        # Create a new thread
        thread = create_thread()
        
        # Add message with title, description, and image file reference
        client.beta.threads.messages.create(
            thread_id=thread.id,
            role="user",
            content=[
                {
                    "type": "text",
                    "text": f"Please analyze this image and generate an SEO-optimized alt text for a festival or rave product. Title: {title}\nShort Description: {short_description}. IMPORTANT: Return only a JSON object in the following format: {{ \"seo_optimized_Alt_tag\": \"YOUR ALT TEXT HERE\" }}. The alt text should be descriptive, include relevant keywords, and be under 125 characters. Do not include any other text or explanation in your response."
                },
                {
                    "type": "image_file",
                    "image_file": {
                        "file_id": file_id
                    }
                }
            ]
        )
        
        # Run the Alt Text Assistant
        run = client.beta.threads.runs.create(
            thread_id=thread.id,
            assistant_id=ALT_TEXT_ASSISTANT_ID,
            instructions=RUN_INSTRUCTIONS
        )
        
        # Wait for completion
        wait_for_run_completion(thread.id, run.id)
        
        # Get the response
        response_text = get_assistant_response(thread.id)
        
        # Extract the alt text from the JSON response
        result = extract_json_from_response(response_text)
        
        # Log the raw response and parsed result
        log_assistant_response(product_id, "alt_text", response_text, result)
        
        if result and "seo_optimized_Alt_tag" in result:
            return result["seo_optimized_Alt_tag"]
        else:
            logger.warning("Could not extract optimized alt text from response")
            return None
    except Exception as e:
        logger.error(f"Error generating optimized alt text: {e}")
        return None
    finally:
        # Clean up the file from OpenAI
        try:
            client.files.delete(file_id)
        except:
            pass

def process_product(product):
    """Process a single product to generate optimized content"""
    logger.info(f"Processing product: {product['id']} - {product['name']}")
    
    # Check if the product has images
    if not product.get('images') or len(product['images']) == 0:
        logger.warning(f"Product {product['id']} has no images, skipping")
        return product
    
    # Get the first image URL
    first_image = product['images'][0]
    image_url = first_image.get('src')
    
    if not image_url:
        logger.warning(f"Product {product['id']} has no image URL, skipping")
        return product
    
    # Generate optimized title
    optimized_title = generate_optimized_title(image_url, product['id'])
    if optimized_title:
        logger.info(f"Generated title: {optimized_title}")
        product['name'] = optimized_title
        
        # Generate SEO-friendly slug and permalink
        new_slug = create_slug(optimized_title)
        base_url = "https://ggbe.groovygallerydesigns.com/product/"
        new_permalink = f"{base_url}{new_slug}/"
        
        logger.info(f"Generated slug: {new_slug}")
        logger.info(f"Generated permalink: {new_permalink}")
        
        product['slug'] = new_slug
        product['permalink'] = new_permalink
    
    # Generate optimized descriptions using the new title
    short_description, long_description = generate_optimized_description(image_url, product['name'], product['id'])
    
    if short_description:
        logger.info(f"Generated short description: {short_description}")
        product['short_description'] = f"<p>{short_description}</p>"
    
    if long_description:
        logger.info(f"Generated long description: {long_description}")
        product['description'] = long_description
    
    # Generate optimized alt text for all images
    if optimized_title and short_description:
        optimized_alt_text = generate_optimized_alt_text(image_url, optimized_title, short_description, product['id'])
        if optimized_alt_text:
            logger.info(f"Generated alt text: {optimized_alt_text}")
            # Update alt text for all images
            for image in product['images']:
                image['alt'] = optimized_alt_text
    
    # Mark the product as optimized
    product['meta_data'] = product.get('meta_data', [])
    
    # Check if _seo_optimized already exists
    seo_optimized_exists = False
    for meta in product['meta_data']:
        if meta.get('key') == '_seo_optimized':
            meta['value'] = 'yes'
            seo_optimized_exists = True
            break
    
    # If it doesn't exist, add it
    if not seo_optimized_exists:
        product['meta_data'].append({
            "key": "_seo_optimized",
            "value": "yes"
        })
    
    return product

def main():
    """Main function to process all products"""
    logger.info("Starting product optimization process")
    
    try:
        # Load the input file
        with open(INPUT_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Create a backup of the original file
        with open(BACKUP_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        logger.info(f"Created backup at {BACKUP_FILE}")
        
        # Extract products from the data
        products = data.get('products', [])
        if not products:
            logger.error("No products found in the input file")
            return
        
        logger.info(f"Found {len(products)} products to process")
        
        # Process each product (limit to 2 for testing if needed)
        # products = products[:2]  # Uncomment to limit processing for testing
        
        optimized_products = []
        for i, product in enumerate(products):
            logger.info(f"Processing product {i+1}/{len(products)}")
            try:
                optimized_product = process_product(product)
                optimized_products.append(optimized_product)
            except Exception as e:
                logger.error(f"Error processing product {product['id']}: {e}")
                # Add the original product to maintain data integrity
                optimized_products.append(product)
        
        # Update the data with optimized products
        data['products'] = optimized_products
        
        # Save the optimized data
        with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Optimization complete. Saved to {OUTPUT_FILE}")
        
        # Also update the original file
        with open(INPUT_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Updated original file at {INPUT_FILE}")
        
    except Exception as e:
        logger.error(f"An error occurred: {e}")

if __name__ == "__main__":
    main()
