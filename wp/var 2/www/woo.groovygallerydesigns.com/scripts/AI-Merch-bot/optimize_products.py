#!/usr/bin/env python3
import os
import json
import time
import logging
import requests
from dotenv import load_dotenv
from openai import OpenAI
from pathlib import Path

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler()]
)
logger = logging.getLogger("product-optimizer")

# Load environment variables
load_dotenv(Path(__file__).parent / '.env')

# OpenAI API key
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')

# Assistant IDs
TITLE_ASSISTANT_ID = os.getenv('TITLE_ASSISTANT_ID')
DESCRIPTION_ASSISTANT_ID = os.getenv('DESCRIPTION_ASSISTANT_ID')
ALT_TEXT_ASSISTANT_ID = os.getenv('ALT_TEXT_ASSISTANT_ID')

# Prompts
TITLE_PROMPT = os.getenv('TITLE_PROMPT')
DESCRIPTION_PROMPT = os.getenv('DESCRIPTION_PROMPT')
ALT_TEXT_PROMPT = os.getenv('ALT_TEXT_PROMPT')

# File paths
PRODUCTS_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/products.json"
OUTPUT_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/optimized_products.json"

# Initialize OpenAI client
client = OpenAI(api_key=OPENAI_API_KEY)

def generate_slug(title):
    """Generate a slug from a title."""
    # Convert to lowercase
    slug = title.lower()
    # Replace spaces with hyphens
    slug = slug.replace(" ", "-")
    # Remove any characters that are not alphanumeric or hyphens
    slug = "".join(c for c in slug if c.isalnum() or c == "-")
    # Remove consecutive hyphens
    while "--" in slug:
        slug = slug.replace("--", "-")
    # Remove leading/trailing hyphens
    slug = slug.strip("-")
    return slug

def run_assistant(assistant_id, prompt, image_url=None, title=None):
    """Create a thread, run the assistant, and return the response."""
    logger.info(f"Running assistant {assistant_id}")
    
    # Format the prompt based on the available information
    formatted_prompt = prompt
    if title:
        formatted_prompt = formatted_prompt.replace("{the title from the previous assistant}", title)
    
    # Make sure the prompt mentions JSON to satisfy API requirements
    if "json" not in formatted_prompt.lower():
        formatted_prompt += " Please format your response as a JSON object."
    
    # Create a message content with the image
    message_content = [{"type": "text", "text": formatted_prompt}]
    
    # Add image if provided
    if image_url:
        message_content.append({
            "type": "image_url",
            "image_url": {
                "url": image_url,
                "detail": "high"
            }
        })
    
    try:
        # Create a new thread (stateless usage)
        thread = client.beta.threads.create()
        logger.info(f"Created thread with ID: {thread.id}")
        
        # Add message to the thread
        client.beta.threads.messages.create(
            thread_id=thread.id,
            role="user",
            content=message_content
        )
        logger.info(f"Added message to thread with image URL: {image_url}")
        
        # Run the assistant with assistants=v2 API version
        run = client.beta.threads.runs.create(
            thread_id=thread.id,
            assistant_id=assistant_id,
            response_format={"type": "json_object"}  # Specify JSON response format
        )
        logger.info(f"Started run with ID: {run.id}")
        
        # Poll for completion with exponential backoff
        max_retries = 10
        retry_count = 0
        while retry_count < max_retries:
            run_status = client.beta.threads.runs.retrieve(
                thread_id=thread.id,
                run_id=run.id
            )
            logger.info(f"Run status: {run_status.status}")
            
            if run_status.status == "completed":
                break
            elif run_status.status in ["failed", "cancelled", "expired"]:
                logger.error(f"Assistant run failed with status: {run_status.status}")
                return None
            
            # Exponential backoff with cap
            sleep_time = min(2 ** retry_count, 8)
            time.sleep(sleep_time)
            retry_count += 1
        
        # If we exhausted retries, return an error
        if retry_count >= max_retries:
            logger.error("Assistant run timed out after maximum retries")
            return None
        
        # Fetch assistant's message
        messages = client.beta.threads.messages.list(thread_id=thread.id)
        
        # Get the first assistant message (should be the only one)
        for message in messages.data:
            if message.role == "assistant":
                # Extract text content from the message
                for content_part in message.content:
                    if content_part.type == "text":
                        try:
                            # Get the raw response text
                            response_text = content_part.text.value
                            logger.info(f"Raw assistant response: {response_text}")
                            
                            # Extract JSON from response (handle code blocks if present)
                            if "```json" in response_text:
                                json_text = response_text.split("```json")[1].split("```")[0].strip()
                            elif "```" in response_text:
                                json_text = response_text.split("```")[1].strip()
                            else:
                                # Try to extract just the JSON part
                                json_match = response_text.strip()
                                if json_match.startswith("{") and json_match.endswith("}"):
                                    json_text = json_match
                                else:
                                    # Try to find JSON object in the text
                                    import re
                                    json_pattern = r'({.*})'
                                    match = re.search(json_pattern, response_text, re.DOTALL)
                                    if match:
                                        json_text = match.group(1)
                                    else:
                                        json_text = response_text
                            
                            logger.info(f"Extracted JSON text: {json_text}")
                            return json.loads(json_text)
                        except json.JSONDecodeError as e:
                            logger.error(f"Failed to parse JSON from assistant response: {e}")
                            logger.error(f"Raw response: {content_part.text.value}")
                            return {"error": "Failed to parse JSON response"}
        
        logger.error("No assistant message found in the thread")
        return {"error": "No response from assistant"}
    
    except Exception as e:
        logger.error(f"Error running assistant: {e}")
        return {"error": str(e)}

def optimize_product(product):
    """Optimize a single product using the assistants."""
    logger.info(f"Optimizing product: {product['id']} - {product['title']}")
    
    # Get primary image URL
    image_url = product.get('primary_image')
    if not image_url:
        logger.warning(f"No primary image for product {product['id']}")
        return product
    
    # Generate optimized title
    title_response = run_assistant(TITLE_ASSISTANT_ID, TITLE_PROMPT, image_url)
    if not title_response or "error" in title_response:
        logger.error(f"Title generation failed for product {product['id']}")
        return product
    
    optimized_title = title_response.get("seo_optimized_title")
    if not optimized_title:
        logger.warning(f"No title generated for product {product['id']}")
        return product
    
    logger.info(f"Generated title: {optimized_title}")
    
    # Generate optimized description using the optimized title
    description_response = run_assistant(
        DESCRIPTION_ASSISTANT_ID, 
        DESCRIPTION_PROMPT, 
        image_url, 
        optimized_title
    )
    if not description_response or "error" in description_response:
        logger.error(f"Description generation failed for product {product['id']}")
        return product
    
    # Extract the description from the response
    # Based on our testing, the key is "seo_optimized_description" without a space
    optimized_description = description_response.get("seo_optimized_description")
    if not optimized_description:
        # Try alternative key formats as fallback
        alternative_keys = [
            "seo_optimized_ description",  # Original fallback with space
            "description",
            "seo_description",
            "optimized_description",
            "product_description"
        ]
        for key in alternative_keys:
            if key in description_response:
                optimized_description = description_response.get(key)
                logger.info(f"Found description under alternative key: {key}")
                break
    
    if not optimized_description:
        logger.warning(f"No description generated for product {product['id']}")
        return product
    
    logger.info(f"Generated description: {optimized_description}")
    
    # Generate optimized alt text
    alt_text_response = run_assistant(
        ALT_TEXT_ASSISTANT_ID, 
        ALT_TEXT_PROMPT, 
        image_url
    )
    if not alt_text_response or "error" in alt_text_response:
        logger.error(f"Alt text generation failed for product {product['id']}")
        return product
    
    # Extract the alt text from the response
    # Based on our testing, the key is "seo_optimized_Alt_tag"
    optimized_alt_text = alt_text_response.get("seo_optimized_Alt_tag")
    if not optimized_alt_text:
        # Try alternative key formats as fallback
        alternative_keys = [
            "alt_text",
            "seo_optimized_alt_text",
            "alt_tag",
            "alt"
        ]
        for key in alternative_keys:
            if key in alt_text_response:
                optimized_alt_text = alt_text_response.get(key)
                logger.info(f"Found alt text under alternative key: {key}")
                break
    
    if not optimized_alt_text:
        logger.warning(f"No alt text generated for product {product['id']}")
        return product
    
    logger.info(f"Generated alt text: {optimized_alt_text}")
    
    # Create optimized slug
    optimized_slug = generate_slug(optimized_title)
    
    # Update the product information
    optimized_product = product.copy()
    optimized_product['original_title'] = product['title']
    optimized_product['original_description'] = product['description']
    optimized_product['original_slug'] = product['slug']
    
    optimized_product['title'] = optimized_title
    optimized_product['description'] = optimized_description
    optimized_product['slug'] = optimized_slug
    
    # Update primary image alt text
    optimized_product['primary_image_alt'] = optimized_alt_text
    
    # Update the alt text in the images array
    if 'images' in optimized_product:
        for image in optimized_product['images']:
            if image.get('is_featured', False):
                image['alt_text'] = optimized_alt_text
    
    # Add "optimized" tag if not already present
    if 'tags' not in optimized_product:
        optimized_product['tags'] = []
    
    # Check if the optimized tag already exists
    has_optimized_tag = False
    for tag in optimized_product['tags']:
        if isinstance(tag, dict) and tag.get('name') == 'optimized':
            has_optimized_tag = True
            break
    
    # Add the tag if it doesn't exist
    if not has_optimized_tag:
        optimized_product['tags'].append({
            'name': 'optimized',
            'slug': 'optimized'
        })
    
    return optimized_product

def save_output(optimized_products, remaining_products):
    """Save the current progress to the output file."""
    output_data = {
        'products': optimized_products + remaining_products,
        'count': len(optimized_products) + len(remaining_products),
        'optimized_count': len(optimized_products),
        'generated_at': time.strftime('%Y-%m-%d %H:%M:%S')
    }
    
    # Save the optimized data
    logger.info(f"Saving optimized data to {OUTPUT_DATA_PATH}")
    try:
        with open(OUTPUT_DATA_PATH, 'w', encoding='utf-8') as file:
            json.dump(output_data, file, ensure_ascii=False, indent=2)
    except Exception as e:
        logger.error(f"Failed to save optimized data: {e}")

def main():
    """Main function to process the product data."""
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
    
    # Process all products
    products_to_process = products
    
    # Process each product
    optimized_products = []
    for i, product in enumerate(products_to_process):
        try:
            logger.info(f"Processing product {i+1} of {len(products_to_process)}: {product['id']} - {product['title']}")
            optimized_product = optimize_product(product)
            optimized_products.append(optimized_product)
            
            # Save progress after every 10 products
            if (i + 1) % 10 == 0:
                logger.info(f"Saving progress ({i+1}/{len(products_to_process)} products processed)")
                save_output(optimized_products, products[i+1:])
                
        except Exception as e:
            logger.error(f"Error processing product {product['id']}: {e}")
            optimized_products.append(product)  # Keep the original product
    
    # Create output data structure and save final result
    save_output(optimized_products, [])
    logger.info("Optimization completed successfully")

if __name__ == "__main__":
    main()
