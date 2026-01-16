<?php
/**
 * Generate randomized product reviews following the specified schema
 * - Total reviews: ~8,500 across 262 products
 * - Average rating: ~4.8 stars
 * - Realistic distribution using lognormal for totals and weighted star distribution
 */

// Database connection
$host = 'localhost';
$dbname = 'woo_groovy';
$username = 'wpuser';
$password = 'way2mcnfch@WSX';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}

// Get all published products
$stmt = $pdo->query("SELECT ID, post_title FROM wp_posts WHERE post_type = 'product' AND post_status = 'publish'");
$products = $stmt->fetchAll(PDO::FETCH_ASSOC);
$total_products = count($products);

echo "Found $total_products products\n";

// Configuration
$target_total_reviews = rand(8200, 8800); // Target ~8,500 reviews
echo "Target total reviews: $target_total_reviews\n";

// Base star distribution for average of 4.8
$base_star_props = [
    1 => 0.003,  // 1 star
    2 => 0.007,  // 2 stars
    3 => 0.030,  // 3 stars
    4 => 0.107,  // 4 stars
    5 => 0.853   // 5 stars
];

// Generate review counts per product using lognormal distribution
$weights = [];
$total_weight = 0;

for ($i = 0; $i < $total_products; $i++) {
    // Generate lognormal weight (μ=0, σ=1.0)
    $u = mt_rand() / mt_getrandmax(); // Random float 0-1
    $norm_inv = sqrt(-2 * log($u)) * cos(2 * M_PI * (mt_rand() / mt_getrandmax()));
    $weight = exp(0 + 1.0 * $norm_inv);

    $weights[] = $weight;
    $total_weight += $weight;
}

// Calculate review counts
$review_counts = [];
$actual_total = 0;

for ($i = 0; $i < $total_products; $i++) {
    $raw_count = $target_total_reviews * ($weights[$i] / $total_weight);
    $count = max(0, round($raw_count));
    $review_counts[] = $count;
    $actual_total += $count;
}

echo "Actual total reviews: $actual_total\n";

// Sample usernames for realistic reviews
$sample_usernames = [
    'Sarah_M', 'John_D', 'Emily_R', 'Michael_T', 'Jessica_L', 'David_W', 'Amanda_S',
    'Chris_B', 'Lisa_H', 'Matt_P', 'Nicole_G', 'Ryan_K', 'Ashley_F', 'Kevin_J',
    'Rachel_C', 'Brandon_N', 'Stephanie_V', 'Tyler_M', 'Lauren_B', 'Josh_R',
    'Samantha_D', 'Alex_H', 'Megan_T', 'Jake_L', 'Hannah_W', 'Cody_S', 'Brittany_P',
    'Austin_G', 'Danielle_K', 'Trevor_F', 'Kaitlyn_J', 'Garrett_C', 'Madison_N',
    'Cole_V', 'Alexis_M', 'Hunter_B', 'Jasmine_R', 'Logan_H', 'Taylor_T'
];

// Sample review texts
$review_templates = [
    "Great quality product! Really happy with this purchase.",
    "Exactly what I was looking for. Fast shipping too.",
    "Love it! Perfect fit and great material.",
    "Excellent customer service and product quality.",
    "Would definitely recommend to others.",
    "Good value for the price.",
    "Nice design and well made.",
    "Arrived quickly and as described.",
    "Perfect! Better than expected.",
    "Really pleased with this item.",
    "Good quality, worth buying.",
    "Looks great and fits perfectly.",
    "Happy with my purchase.",
    "Solid product, good craftsmanship.",
    "Fantastic! Will buy again."
];

// Clear existing reviews (if any)
$pdo->exec("DELETE FROM wp_comments WHERE comment_type = 'review'");
$pdo->exec("DELETE FROM wp_commentmeta WHERE comment_id NOT IN (SELECT comment_ID FROM wp_comments)");

echo "Generating reviews...\n";

$total_inserted = 0;
$running_rating_sum = 0;

foreach ($products as $index => $product) {
    $product_id = $product['ID'];
    $review_count = $review_counts[$index];

    if ($review_count == 0) continue;

    // Generate star distribution for this product
    $star_counts = [1 => 0, 2 => 0, 3 => 0, 4 => 0, 5 => 0];

    // Add small random noise to base proportions
    $props = [];
    $noise_sum = 0;

    for ($star = 1; $star <= 4; $star++) {
        $noise = (mt_rand() / mt_getrandmax() - 0.5) * 0.02; // Small noise ±0.01
        $noise_sum += $noise;
        $props[$star] = $base_star_props[$star] + $noise;
    }

    // 5-star gets the balancing noise
    $props[5] = $base_star_props[5] - $noise_sum;

    // Clamp negatives and renormalize
    $prop_sum = 0;
    foreach ($props as $star => $prop) {
        $props[$star] = max(0, $prop);
        $prop_sum += $props[$star];
    }

    // Renormalize
    foreach ($props as $star => $prop) {
        $props[$star] = $prop / $prop_sum;
    }

    // Distribute reviews across stars
    $remaining = $review_count;
    for ($star = 1; $star <= 5; $star++) {
        if ($star == 5) {
            $star_counts[$star] = $remaining; // Give remainder to 5-star
        } else {
            $count = round($review_count * $props[$star]);
            $star_counts[$star] = min($count, $remaining);
            $remaining -= $star_counts[$star];
        }
    }

    // Insert reviews for this product
    $product_rating_sum = 0;

    for ($star = 1; $star <= 5; $star++) {
        for ($i = 0; $i < $star_counts[$star]; $i++) {
            $username = $sample_usernames[array_rand($sample_usernames)];
            $review_text = $review_templates[array_rand($review_templates)];

            // Random date within last 2 years
            $random_date = date('Y-m-d H:i:s', strtotime('-' . rand(1, 730) . ' days'));

            // Insert comment
            $stmt = $pdo->prepare("
                INSERT INTO wp_comments (
                    comment_post_ID,
                    comment_author,
                    comment_author_email,
                    comment_content,
                    comment_date,
                    comment_date_gmt,
                    comment_approved,
                    comment_type
                ) VALUES (?, ?, ?, ?, ?, ?, '1', 'review')
            ");

            $email = strtolower($username) . '@example.com';
            $stmt->execute([
                $product_id,
                $username,
                $email,
                $review_text,
                $random_date,
                $random_date
            ]);

            $comment_id = $pdo->lastInsertId();

            // Insert rating meta
            $stmt = $pdo->prepare("
                INSERT INTO wp_commentmeta (comment_id, meta_key, meta_value)
                VALUES (?, 'rating', ?)
            ");
            $stmt->execute([$comment_id, $star]);

            $total_inserted++;
            $product_rating_sum += $star;
            $running_rating_sum += $star;
        }
    }

    // Update product rating average and count
    $avg_rating = $review_count > 0 ? $product_rating_sum / $review_count : 0;

    // Update or insert product rating meta
    $stmt = $pdo->prepare("
        INSERT INTO wp_postmeta (post_id, meta_key, meta_value)
        VALUES (?, '_wc_average_rating', ?)
        ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)
    ");
    $stmt->execute([$product_id, number_format($avg_rating, 2)]);

    $stmt = $pdo->prepare("
        INSERT INTO wp_postmeta (post_id, meta_key, meta_value)
        VALUES (?, '_wc_review_count', ?)
        ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)
    ");
    $stmt->execute([$product_id, $review_count]);

    if ($index % 50 == 0 && $index > 0) {
        echo "Processed $index products...\n";
    }
}

$overall_avg = $total_inserted > 0 ? $running_rating_sum / $total_inserted : 0;

echo "\n=== SUMMARY ===\n";
echo "Total reviews inserted: $total_inserted\n";
echo "Overall average rating: " . number_format($overall_avg, 2) . "\n";
echo "Target average was: 4.80\n";
echo "Products with reviews: " . count(array_filter($review_counts)) . "\n";
echo "Done!\n";

?>