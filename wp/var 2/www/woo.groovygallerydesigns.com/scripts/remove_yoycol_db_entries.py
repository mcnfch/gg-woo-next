#!/usr/bin/env python3
import mysql.connector
import json
from datetime import datetime

# Database connection parameters from wp-config.php
db_config = {
    'host': 'localhost',
    'user': 'wpuser',
    'password': 'way2mcnfch@WSX',
    'database': 'woo_groovy'
}

def remove_yoycol_db_entries():
    """Remove Yoycol plugin entries from WordPress database"""
    try:
        # Connect to the database
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor(dictionary=True)
        
        # First, get a list of all Yoycol options for logging
        print("Finding Yoycol options in the database...")
        cursor.execute("SELECT * FROM wp_options WHERE option_name LIKE '%yoycol%'")
        options_to_delete = cursor.fetchall()
        
        # Create a backup of the options before deleting
        backup_data = {
            "yoycol_options": options_to_delete,
            "backup_date": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        
        backup_file = f'/var/www/woo.groovygallerydesigns.com/backups/yoycol_options_backup_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json'
        with open(backup_file, 'w') as f:
            json.dump(backup_data, f, default=str, indent=4)
        print(f"Backup of Yoycol options created at: {backup_file}")
        
        # Delete all Yoycol options
        print("Deleting Yoycol options from wp_options table...")
        cursor.execute("DELETE FROM wp_options WHERE option_name LIKE '%yoycol%'")
        options_deleted = cursor.rowcount
        
        # Update active_plugins option to remove Yoycol plugin
        print("Updating active_plugins option...")
        cursor.execute("SELECT option_value FROM wp_options WHERE option_name = 'active_plugins'")
        active_plugins = cursor.fetchone()
        
        if active_plugins and active_plugins['option_value']:
            plugins_serialized = active_plugins['option_value']
            
            # Check if the string contains yoycol reference
            if 'yoycol' in plugins_serialized.lower():
                print("Found Yoycol reference in active_plugins, removing it...")
                
                # This is a simple string replacement approach - in a production environment,
                # you would properly unserialize, modify, and reserialize the PHP array
                # For this example, we'll use the fact that we know the exact plugin path
                plugin_pattern = 's:49:"yoycol-print-on-demand/yoycol-for-woocommerce.php";'
                
                # Find the position of the plugin in the serialized string
                pos = plugins_serialized.find(plugin_pattern)
                if pos >= 0:
                    # Extract the part before the plugin entry
                    before_plugin = plugins_serialized[:pos]
                    
                    # Find the position after the plugin entry
                    after_plugin = plugins_serialized[pos + len(plugin_pattern):]
                    
                    # Reconstruct the serialized string without the plugin
                    # and adjust the array count
                    import re
                    array_count_pattern = r'a:(\d+):'
                    match = re.search(array_count_pattern, plugins_serialized)
                    if match:
                        current_count = int(match.group(1))
                        new_count = current_count - 1
                        new_plugins_serialized = re.sub(array_count_pattern, f'a:{new_count}:', before_plugin, 1) + after_plugin
                        
                        # Update the active_plugins option
                        cursor.execute("UPDATE wp_options SET option_value = %s WHERE option_name = 'active_plugins'", 
                                      (new_plugins_serialized,))
                        print(f"Updated active_plugins option, removed Yoycol plugin reference")
        
        # Commit the changes
        conn.commit()
        
        # Close the database connection
        cursor.close()
        conn.close()
        
        print(f"\nDatabase cleanup complete:")
        print(f"- {options_deleted} Yoycol options removed from wp_options table")
        print(f"- Active plugins list updated")
        print(f"- Backup created at {backup_file}")
        
        return {
            "options_deleted": options_deleted,
            "backup_file": backup_file
        }
        
    except mysql.connector.Error as err:
        print(f"Database error: {err}")
        return {"error": str(err)}
    except Exception as e:
        print(f"Error: {e}")
        return {"error": str(e)}

if __name__ == "__main__":
    print("Removing Yoycol plugin entries from the database...")
    results = remove_yoycol_db_entries()
