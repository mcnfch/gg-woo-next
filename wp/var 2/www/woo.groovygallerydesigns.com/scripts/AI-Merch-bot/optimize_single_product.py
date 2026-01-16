#!/usr/bin/env python3
"""
Script to optimize a single product using OpenAI Assistants.
"""

import json
import logging
import os
import sys
import time
from dotenv import load_dotenv
from openai import OpenAI
import httpx

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger('product-optimizer')

# Get API key and assistant IDs from environment variables
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
TITLE_ASSISTANT_ID = os.getenv('TITLE_ASSISTANT_ID')
DESCRIPTION_ASSISTANT_ID = os.getenv('DESCRIPTION_ASSISTANT_ID')
ALT_TEXT_ASSISTANT_ID = os.getenv('ALT_TEXT_ASSISTANT_ID')
TITLE_PROMPT = os.getenv('TITLE_PROMPT')
DESCRIPTION_PROMPT = os.getenv('DESCRIPTION_PROMPT')
ALT_TEXT_PROMPT = os.getenv('ALT_TEXT_PROMPT')

# File paths
PRODUCTS_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/products.json"
OUTPUT_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/fixed_product.json"

# Initialize OpenAI client
client = OpenAI(api_key=OPENAI_API_KEY)

def run_assistant(assistant_id, prompt, image_url=None, title=None):
    """
    Run an assistant on the provided prompt and return the response.
    Creates a new thread for each request, making this stateless.
    """
    # Create a new thread
    thread = client.beta.threads.create()
    logger.info(f"Created thread with ID: {thread.id}")
    
    # Prepare message content with image if provided
    message_content = []
    # Add JSON format requirement to the prompt
    modified_prompt = prompt + "\n\nPlease respond in JSON format."
    message_content.append({"type": "text", "text": modified_prompt})
    
    if image_url:
        message_content.append({
            "type": "image_url",
            "image_url": {"url": image_url}
        })
    
    # Add title to prompt if provided
    if title:
        message_content.append({"type": "text", "text": f"Product Title: {title}"})
    
    # Add message to thread
    message = client.beta.threads.messages.create(
        thread_id=thread.id,
        role="user",
        content=message_content
    )
    logger.info(f"Added message to thread with image URL: {image_url}")
    
    # Run the assistant
    run = client.beta.threads.runs.create(
        thread_id=thread.id,
        assistant_id=assistant_id
    )
    logger.info(f"Started run with ID: {run.id}")
    
    # Poll for completion with exponential backoff
    backoff = 1
    max_backoff = 16
    
    while True:
        # Get the run status
        run = client.beta.threads.runs.retrieve(
            thread_id=thread.id,
            run_id=run.id
        )
        logger.info(f"Run status: {run.status}")
        
        if run.status == "completed":
            break
            
        # If still running, wait with exponential backoff
        time.sleep(backoff)
        backoff = min(backoff * 2, max_backoff)
    
    # Get the assistant's response
    messages = client.beta.threads.messages.list(
        thread_id=thread.id
    )
    
    # Get the last message from the assistant
    assistant_response = None
    for message in messages.data:
        if message.role == "assistant":
            assistant_response = message.content[0].text.value
            break
    
    logger.info(f"Raw assistant response: {assistant_response}")
    
    # Extract JSON content from the response
    # Look for JSON content between code blocks, or just parse the whole thing as JSON
    try:
        # Try to find JSON between code blocks
        if "```json" in assistant_response and "```" in assistant_response.split("```json", 1)[1]:
            json_text = assistant_response.split("```json", 1)[1].split("```", 1)[0].strip()
        elif "```" in assistant_response and "```" in assistant_response.split("```", 1)[1]:
            json_text = assistant_response.split("```", 1)[1].split("```", 1)[0].strip()
        else:
            # If no code blocks, try to parse the entire response as JSON
            json_text = assistant_response.strip()
        
        logger.info(f"Extracted JSON text: {json_text}")
        return json.loads(json_text)
    
    except json.JSONDecodeError:
        # If JSON parsing fails, try to extract just the key-value pairs
        try:
            # Look for content like "key": "value" pattern
            cleaned_json = "{"
            lines = assistant_response.strip().split('\n')
            for line in lines:
                if ":" in line and not "{" in line and not "}" in line:
                    cleaned_json += line.strip() + ","
            
            # Remove trailing comma and close the JSON object
            if cleaned_json.endswith(","):
                cleaned_json = cleaned_json[:-1]
            cleaned_json += "}"
            
            return json.loads(cleaned_json)
        except:
            # If all parsing attempts fail, return a simple object with the full response
            logger.warning(f"Failed to parse JSON from response: {assistant_response}")
            return {"full_response": assistant_response}

def optimize_product(product):
    """Optimize a single product by generating title, description, and alt text."""
    logger.info(f"Optimizing product: {product['id']} - {product['title']}")
    
    # Make a copy of the product to avoid modifying the original
    optimized_product = product.copy()
    
    # Get the primary image URL
    primary_image = None
    for image in product.get('images', []):
        if image.get('is_featured', False):
            primary_image = image
            break
    
    if not primary_image:
        # If no featured image, use the first image
        if product.get('images'):
            primary_image = product['images'][0]
    
    if not primary_image:
        logger.warning(f"No image found for product {product['id']}")
        return optimized_product
    
    image_url = primary_image.get('url')
    if not image_url:
        logger.warning(f"No image URL found for product {product['id']}")
        return optimized_product
    
    # Generate optimized title
    logger.info(f"Running assistant {TITLE_ASSISTANT_ID}")
    title_response = run_assistant(TITLE_ASSISTANT_ID, TITLE_PROMPT, image_url)
    
    # Extract title from response
    optimized_title = None
    if 'seo_optimized_title' in title_response:
        optimized_title = title_response['seo_optimized_title']
    elif 'title' in title_response:
        optimized_title = title_response['title']
    elif 'product_title' in title_response:
        optimized_title = title_response['product_title']
    else:
        # Try to find any key that might contain the title
        for key in title_response:
            if 'title' in key.lower():
                optimized_title = title_response[key]
                break
    
    if not optimized_title:
        logger.warning(f"Failed to extract title from response: {title_response}")
        optimized_title = product['title']  # Keep original if extraction failed
    
    logger.info(f"Generated title: {optimized_title}")
    
    # Generate optimized description
    logger.info(f"Running assistant {DESCRIPTION_ASSISTANT_ID}")
    description_response = run_assistant(DESCRIPTION_ASSISTANT_ID, DESCRIPTION_PROMPT, image_url)
    
    # Extract description from response
    optimized_description = None
    if 'description' in description_response:
        optimized_description = description_response['description']
    elif 'product_description' in description_response:
        optimized_description = description_response['product_description']
        logger.info(f"Found description under alternative key: product_description")
    elif 'seo_description' in description_response:
        optimized_description = description_response['seo_description']
    else:
        # Try to find any key that might contain the description
        for key in description_response:
            if 'description' in key.lower():
                optimized_description = description_response[key]
                logger.info(f"Found description under alternative key: {key}")
                break
    
    if not optimized_description:
        logger.warning(f"Failed to extract description from response: {description_response}")
        optimized_description = product.get('description', '')  # Keep original if extraction failed
    
    logger.info(f"Generated description: {optimized_description}")
    
    # Generate slug from title
    optimized_slug = optimized_title.lower().replace(' – ', '-').replace(' - ', '-').replace(' ', '-')
    # Remove any non-alphanumeric characters except hyphens
    import re
    optimized_slug = re.sub(r'[^a-zA-Z0-9-]', '', optimized_slug)
    # Replace multiple hyphens with a single hyphen
    optimized_slug = re.sub(r'-+', '-', optimized_slug)
    
    # Generate optimized alt text for each image
    for i, image in enumerate(optimized_product.get('images', [])):
        image_url = image.get('url')
        if not image_url:
            continue
        
        logger.info(f"Running assistant {ALT_TEXT_ASSISTANT_ID}")
        alt_text_response = run_assistant(ALT_TEXT_ASSISTANT_ID, ALT_TEXT_PROMPT, image_url)
        
        # Extract alt text from response
        alt_text = None
        if 'alt_text' in alt_text_response:
            alt_text = alt_text_response['alt_text']
            logger.info(f"Found alt text under alternative key: alt_text")
        elif 'image_alt_text' in alt_text_response:
            alt_text = alt_text_response['image_alt_text']
        else:
            # Try to find any key that might contain alt text
            for key in alt_text_response:
                if 'alt' in key.lower() or 'text' in key.lower():
                    alt_text = alt_text_response[key]
                    logger.info(f"Found alt text under alternative key: {key}")
                    break
        
        if not alt_text:
            logger.warning(f"Failed to extract alt text from response: {alt_text_response}")
            continue
        
        logger.info(f"Generated alt text: {alt_text}")
        image['alt_text'] = alt_text
    
    # Update the product with optimized data
    optimized_product['title'] = optimized_title
    optimized_product['description'] = optimized_description
    optimized_product['slug'] = optimized_slug
    
    return optimized_product

def main():
    """Main function to process a single product."""
    # Load product data
    logger.info(f"Loading product data from {PRODUCTS_DATA_PATH}")
    try:
        with open(PRODUCTS_DATA_PATH, 'r', encoding='utf-8') as file:
            data = json.load(file)
    except Exception as e:
        logger.error(f"Failed to load product data: {e}")
        return
    
    products = data.get('products', [])
    logger.info(f"Loaded {len(products)} products")
    
    # Find product with ID 10533
    target_product = None
    for product in products:
        if product.get('id') == 10533:
            target_product = product
            break
    
    if not target_product:
        logger.error("Product with ID 10533 not found")
        return
    
    # Optimize the single product
    optimized_product = optimize_product(target_product)
    
    # Create output data structure and save result
    output_data = {
        'product': optimized_product,
        'generated_at': time.strftime('%Y-%m-%d %H:%M:%S')
    }
    
    # Save the optimized data
    logger.info(f"Saving optimized data to {OUTPUT_DATA_PATH}")
    try:
        with open(OUTPUT_DATA_PATH, 'w', encoding='utf-8') as file:
            json.dump(output_data, file, ensure_ascii=False, indent=2)
        logger.info("Optimization completed successfully")
    except Exception as e:
        logger.error(f"Failed to save optimized data: {e}")

if __name__ == "__main__":
    main()
