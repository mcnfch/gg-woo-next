High-Level Workflow for AI SEO Merchandising Plugin
1.	Product Selection
    o	User selects individual products or batches for AI optimization.
2.	Image Processing & Description Generation
    o	Obtain product image URLs.
    o	AI vision instance analyzes all images and generates a guided detailed description for another ai instance to distill the 
    common denominator from all of the descriptions.
3.	Title Generation
    o	Vision passes description to this AI instance.
    o	This AI uses predefined rules, SEO search intent training, and a keyword dataset to create an SEO-friendly title.
4.	Description Generation
    o	Image description and AI-generated title are sent to another AI instance.
    o	AI applies SEO search intent training, rules, and keyword dataset to craft an optimized product description.
5.	Data Validation & Enhancement (Optional)
    o	AI checks for missing or weak metadata (e.g., alt text, tags).
    o	Replace his alt tags with vision description
6.	WooCommerce Product Update
    o	AI-generated title and description are updated in WooCommerce.
    o	Optional: AI can also optimize short descriptions and meta descriptions for SEO.
7.	Logging & Reporting
    o	Generate logs for AI changes made.
o	Provide a report of modifications for review.

