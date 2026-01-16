<?php
/**
 * Script to optimize just the description for a single product
 */

// Load WordPress environment
require_once('/var/www/woo.groovygallerydesigns.com/wp-load.php');

// Configure logging
function log_message($message) {
    error_log($message, 0);
}

// Get API key and assistant IDs from environment variables
$OPENAI_API_KEY = getenv('OPENAI_API_KEY');
$DESCRIPTION_ASSISTANT_ID = getenv('DESCRIPTION_ASSISTANT_ID');
$DESCRIPTION_PROMPT = getenv('DESCRIPTION_PROMPT');

// File paths
$PRODUCT_ID = 10533;
$OUTPUT_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/fixed_description.json";

// Initialize OpenAI client
function run_assistant($assistant_id, $prompt, $image_url = null, $title = null) {
    // Create a new thread
    $thread = json_decode(file_get_contents("https://api.openai.com/v1/threads"), true);
    log_message("Created thread with ID: " . $thread['id']);
    
    // Prepare message content with image if provided
    $message_content = [];
    // Add JSON format requirement to the prompt
    $modified_prompt = $prompt . "\n\nPlease keep the description between 20-30 words and focused on festival/rave keywords. Respond in JSON format.";
    $message_content[] = ["type" => "text", "text" => $modified_prompt];
    
    if ($image_url) {
        $message_content[] = [
            "type" => "image_url",
            "image_url" => ["url" => $image_url]
        ];
    }
    
    // Add title to prompt if provided
    if ($title) {
        $message_content[] = ["type" => "text", "text" => "Product Title: " . $title];
    }
    
    // Add message to thread
    $message = json_decode(file_get_contents("https://api.openai.com/v1/threads/" . $thread['id'] . "/messages"), true);
    log_message("Added message to thread with image URL: " . $image_url);
    
    // Run the assistant
    $run = json_decode(file_get_contents("https://api.openai.com/v1/threads/" . $thread['id'] . "/runs"), true);
    log_message("Started run with ID: " . $run['id']);
    
    // Poll for completion with exponential backoff
    $backoff = 1;
    $max_backoff = 16;
    
    while (true) {
        // Get the run status
        $run_status = json_decode(file_get_contents("https://api.openai.com/v1/threads/" . $thread['id'] . "/runs/" . $run['id']), true);
        log_message("Run status: " . $run_status['status']);
        
        if ($run_status['status'] == "completed") {
            break;
        }
        
        // If still running, wait with exponential backoff
        sleep($backoff);
        $backoff = min($backoff * 2, $max_backoff);
    }
    
    // Get the assistant's response
    $messages = json_decode(file_get_contents("https://api.openai.com/v1/threads/" . $thread['id'] . "/messages"), true);
    
    // Get the last message from the assistant
    $assistant_response = null;
    foreach ($messages['data'] as $message) {
        if ($message['role'] == "assistant") {
            $assistant_response = $message['content'][0]['text']['value'];
            break;
        }
    }
    
    log_message("Raw assistant response: " . $assistant_response);
    
    // Extract JSON content from the response
    try {
        // Try to find JSON between code blocks
        if ("```json" === substr($assistant_response, 0, 7) && strpos(substr($assistant_response, 7), "```") !== false) {
            $json_text = substr($assistant_response, 7, strpos(substr($assistant_response, 7), "```") - 7);
        } elseif ("```" === substr($assistant_response, 0, 3) && strpos(substr($assistant_response, 3), "```") !== false) {
            $json_text = substr($assistant_response, 3, strpos(substr($assistant_response, 3), "```") - 3);
        } else {
            // If no code blocks, try to parse the entire response as JSON
            $json_text = $assistant_response;
        }
        
        log_message("Extracted JSON text: " . $json_text);
        return json_decode($json_text, true);
    } catch (Exception $e) {
        // If JSON parsing fails, try to extract just the key-value pairs
        try {
            // Look for content like "key": "value" pattern
            $cleaned_json = "{";
            $lines = explode("\n", $assistant_response);
            foreach ($lines as $line) {
                if (strpos($line, ":") !== false && strpos($line, "{") === false && strpos($line, "}") === false) {
                    $cleaned_json .= trim($line) . ",";
                }
            }
            
            // Remove trailing comma and close the JSON object
            if (substr($cleaned_json, -1) === ",") {
                $cleaned_json = substr($cleaned_json, 0, -1);
            }
            $cleaned_json .= "}";
            
            return json_decode($cleaned_json, true);
        } catch (Exception $e) {
            // If all parsing attempts fail, return a simple object with the full response
            log_message("Failed to parse JSON from response: " . $assistant_response);
            return ["full_response" => $assistant_response];
        }
    }
}

function main() {
    // Hard-code the product ID and title since we know exactly what we're working with
    $product_id = 10533;
    $title = "Neon Rave Sunglasses – Bright LED Frames";
    $image_url = "https://ggbe.groovygallerydesigns.com/wp-content/uploads/2025/04/kf-S7d811143470e4af3bac81447e05b1b26X.webp";
    
    log_message("Optimizing description for product: " . $product_id . " - " . $title);
    
    // Generate optimized description
    log_message("Running assistant " . $DESCRIPTION_ASSISTANT_ID);
    $description_response = run_assistant($DESCRIPTION_ASSISTANT_ID, $DESCRIPTION_PROMPT, $image_url, $title);
    
    // Extract description from response
    $optimized_description = null;
    if (isset($description_response['description'])) {
        $optimized_description = $description_response['description'];
    } elseif (isset($description_response['product_description'])) {
        $optimized_description = $description_response['product_description'];
        log_message("Found description under alternative key: product_description");
    } elseif (isset($description_response['seo_description'])) {
        $optimized_description = $description_response['seo_description'];
    } else {
        // Try to find any key that might contain the description
        foreach ($description_response as $key => $value) {
            if (strpos(strtolower($key), 'description') !== false) {
                $optimized_description = $value;
                log_message("Found description under alternative key: " . $key);
                break;
            }
        }
    }
    
    if (!$optimized_description) {
        log_message("Failed to extract description from response: " . json_encode($description_response));
        return;
    }
    
    log_message("Generated description: " . $optimized_description);
    
    // Create output data structure and save result
    $output_data = [
        'product_id' => $product_id,
        'title' => $title,
        'description' => $optimized_description,
        'generated_at' => date('Y-m-d H:i:s')
    ];
    
    // Save the optimized data
    log_message("Saving optimized description to " . $OUTPUT_DATA_PATH);
    file_put_contents($OUTPUT_DATA_PATH, json_encode($output_data, JSON_PRETTY_PRINT));
    
    // Update the post content
    $result = wp_update_post([
        'ID' => $product_id,
        'post_content' => $optimized_description
    ]);
    
    if ($result) {
        log_message("Description updated successfully");
    } else {
        log_message("Failed to update description");
    }
    
    log_message("Description optimization completed successfully");
}

main();
