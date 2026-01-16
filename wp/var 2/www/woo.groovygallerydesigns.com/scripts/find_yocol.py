#!/usr/bin/env python3
import mysql.connector
import json

# Database connection parameters from wp-config.php
db_config = {
    'host': 'localhost',
    'user': 'wpuser',
    'password': 'way2mcnfch@WSX',
    'database': 'woo_groovy'
}

def search_for_yoycol():
    """Search for Yoycol plugin in WordPress database"""
    try:
        # Connect to the database
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor(dictionary=True)
        
        results = {
            'plugin_table': [],
            'options_table': [],
            'postmeta_table': []
        }
        
        # Search in wp_options table for plugin options
        print("Searching in wp_options table...")
        cursor.execute("SELECT * FROM wp_options WHERE option_name LIKE '%yoycol%'")
        options_results = cursor.fetchall()
        results['options_table'] = options_results
        
        # Search in wp_plugins table if it exists
        print("Checking if wp_plugins table exists...")
        cursor.execute("SHOW TABLES LIKE 'wp_plugins'")
        if cursor.fetchone():
            cursor.execute("SELECT * FROM wp_plugins WHERE plugin_name LIKE '%yoycol%'")
            plugin_results = cursor.fetchall()
            results['plugin_table'] = plugin_results
        else:
            print("wp_plugins table does not exist")
        
        # Search in active plugins option
        print("Searching in active plugins option...")
        cursor.execute("SELECT option_value FROM wp_options WHERE option_name = 'active_plugins'")
        active_plugins = cursor.fetchone()
        
        if active_plugins and active_plugins['option_value']:
            plugins = active_plugins['option_value']
            if 'yoycol' in plugins.lower():
                print("Found 'yoycol' reference in active_plugins option")
                results['active_plugins'] = plugins
        
        # Search in wp_postmeta for any Yoycol related metadata
        print("Searching in wp_postmeta table...")
        cursor.execute("SELECT * FROM wp_postmeta WHERE meta_key LIKE '%yoycol%' OR meta_value LIKE '%yoycol%' LIMIT 50")
        postmeta_results = cursor.fetchall()
        results['postmeta_table'] = postmeta_results
        
        # Close the database connection
        cursor.close()
        conn.close()
        
        # Save results to a file
        with open('/var/www/woo.groovygallerydesigns.com/data/yoycol_search_results.json', 'w') as f:
            json.dump(results, f, default=str, indent=4)
        
        return results
        
    except mysql.connector.Error as err:
        print(f"Database error: {err}")
        return {"error": str(err)}
    except Exception as e:
        print(f"Error: {e}")
        return {"error": str(e)}

if __name__ == "__main__":
    print("Searching for Yoycol plugin references in the database...")
    results = search_for_yoycol()
    
    # Print summary of results
    print("\nSearch Results Summary:")
    for table, data in results.items():
        if isinstance(data, list):
            print(f"{table}: {len(data)} matches found")
        else:
            print(f"{table}: Data found")
    
    print(f"\nDetailed results saved to /var/www/woo.groovygallerydesigns.com/data/yoycol_search_results.json")
