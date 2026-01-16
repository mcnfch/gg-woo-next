#!/usr/bin/env python3
"""
Script to create a JSON file with database schema information
"""

import json
import subprocess
import sys

def run_command(cmd):
    """Run a shell command and return the output"""
    process = subprocess.run(
        cmd, 
        shell=True, 
        stdout=subprocess.PIPE, 
        stderr=subprocess.PIPE,
        text=True
    )
    
    if process.returncode != 0:
        print(f"Error executing command: {process.stderr}", file=sys.stderr)
        sys.exit(1)
    
    return process.stdout

# Get database schema information
schema_query = """
SELECT table_name, column_name, data_type, column_type, is_nullable, column_key, extra 
FROM information_schema.columns 
WHERE table_schema = DATABASE() 
ORDER BY table_name, ordinal_position
"""

cmd = f'cd /var/www/woo.groovygallerydesigns.com && wp db query "{schema_query}" --allow-root --skip-plugins'
schema_output = run_command(cmd)

# Parse the output into a structured dictionary
schema = {}
lines = schema_output.strip().split('\n')

# Skip header and separator rows
header = lines[0]
data_start = 2  # Skip header and separator rows

for line in lines[data_start:]:
    if not line.strip() or line.startswith('+-'):
        continue
    
    # Split by | and strip whitespace
    parts = [part.strip() for part in line.split('|')]
    
    if len(parts) < 8:  # Expecting 8 parts (with | at start and end)
        continue
    
    table_name = parts[1]
    column_info = {
        "column_name": parts[2],
        "data_type": parts[3],
        "column_type": parts[4],
        "is_nullable": parts[5],
        "column_key": parts[6],
        "extra": parts[7]
    }
    
    if table_name not in schema:
        schema[table_name] = []
    
    schema[table_name].append(column_info)

# Save to JSON file
with open('/var/www/woo.groovygallerydesigns.com/data/db_tables.json', 'w') as f:
    json.dump(schema, f, indent=2)

print(f"Schema exported to /var/www/woo.groovygallerydesigns.com/data/db_tables.json")
print(f"Total tables: {len(schema)}")
print(f"Sample table: {next(iter(schema))}")
