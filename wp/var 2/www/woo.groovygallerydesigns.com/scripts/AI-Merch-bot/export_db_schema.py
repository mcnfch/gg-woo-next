#!/usr/bin/env python3
"""
Script to export the MySQL database schema to JSON format
"""

import json
import logging
import os
import subprocess
import sys

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger('schema-exporter')

# File paths
OUTPUT_PATH = "/var/www/woo.groovygallerydesigns.com/data/db_schema.json"
WP_PATH = "/var/www/woo.groovygallerydesigns.com"

def run_wp_command(cmd):
    """Run a WordPress CLI command."""
    full_cmd = f"cd {WP_PATH} && wp {cmd} --allow-root"
    logger.info(f"Running command: {full_cmd}")
    
    try:
        result = subprocess.run(
            full_cmd, 
            shell=True, 
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        return result.stdout.strip()
    except subprocess.CalledProcessError as e:
        logger.error(f"Command failed: {e.stderr}")
        raise
    except Exception as e:
        logger.error(f"Error executing command: {e}")
        raise

def get_table_structure(table_name):
    """Get the structure of a specific table."""
    cmd = f"db query 'DESCRIBE {table_name}'"
    result = run_wp_command(cmd)
    
    # Parse the output into structured data
    columns = []
    lines = result.split('\n')
    if len(lines) <= 1:
        return []
    
    # Skip header line
    for line in lines[1:]:
        if not line.strip():
            continue
        
        # Split by | and strip whitespace
        parts = [part.strip() for part in line.split('|')]
        if len(parts) >= 6:
            column = {
                "Field": parts[1],
                "Type": parts[2],
                "Null": parts[3],
                "Key": parts[4],
                "Default": parts[5],
                "Extra": parts[6] if len(parts) > 6 else ""
            }
            columns.append(column)
    
    return columns

def get_table_indexes(table_name):
    """Get the indexes of a specific table."""
    cmd = f"db query 'SHOW INDEXES FROM {table_name}'"
    result = run_wp_command(cmd)
    
    # Parse the output into structured data
    indexes = []
    lines = result.split('\n')
    if len(lines) <= 1:
        return []
    
    # Skip header line
    for line in lines[1:]:
        if not line.strip():
            continue
        
        # Split by | and strip whitespace
        parts = [part.strip() for part in line.split('|')]
        if len(parts) >= 13:
            index = {
                "Table": parts[1],
                "Non_unique": parts[2],
                "Key_name": parts[3],
                "Seq_in_index": parts[4],
                "Column_name": parts[5],
                "Collation": parts[6],
                "Cardinality": parts[7],
                "Sub_part": parts[8],
                "Packed": parts[9],
                "Null": parts[10],
                "Index_type": parts[11],
                "Comment": parts[12],
                "Index_comment": parts[13] if len(parts) > 13 else ""
            }
            indexes.append(index)
    
    return indexes

def main():
    """Main function to export database schema to JSON."""
    # Get all tables
    tables_output = run_wp_command("db tables --all-tables")
    tables = [table.strip() for table in tables_output.split('\n') if table.strip()]
    
    logger.info(f"Found {len(tables)} tables in the database")
    
    # Initialize the schema dictionary
    schema = {}
    
    # Process each table
    for i, table in enumerate(tables):
        logger.info(f"Processing table {i+1} of {len(tables)}: {table}")
        
        schema[table] = {
            "columns": get_table_structure(table),
            "indexes": get_table_indexes(table)
        }
    
    # Save the schema to JSON file
    logger.info(f"Saving database schema to {OUTPUT_PATH}")
    try:
        with open(OUTPUT_PATH, 'w', encoding='utf-8') as file:
            json.dump(schema, file, ensure_ascii=False, indent=2)
        logger.info("Database schema export completed successfully")
    except Exception as e:
        logger.error(f"Failed to save database schema: {e}")

if __name__ == "__main__":
    main()
