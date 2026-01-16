# AI Plugin Form Plan

## I. Settings Page

### A. API Configuration
1.  API Key Field (for GPT-4 Vision)
    *   Type: Text
    *   Description: Enter your OpenAI API key
    *   Validation: Check if the key is valid

### B. SEO Rules
1.  Title Character Limit
    *   Type: Number
    *   Description: Maximum characters for product titles
    *   Default: 60
2.  Description Keyword Density
    *   Type: Number
    *   Description: Target keyword density in product descriptions (%)
    *   Default: 2

### C. Merchandising Guidelines
1.  Category Mapping
    *   Type: Text Area
    *   Description: Map product categories to specific AI instructions (JSON format)
2.  Content Guidelines
    *   Type: Text Area
    *   Description: Define content do's and don'ts for AI (JSON format)

## II. Product Edit Screen Enhancements

### A. Optimize Button
*   Action: Triggers AI analysis and draft generation

### B. Redo Button
*   Action: Re-triggers AI analysis and draft generation

### C. Draft Preview
*   Display: Side-by-side comparison of original and AI-generated content
*   Elements:
    1.  Title (Original vs. Draft)
    2.  Description (Original vs. Draft)
    3.  Meta Data (Original vs. Draft)
    4.  Alt Text (Original vs. Draft)

## III. Bulk Optimization UI

### A. Bulk Actions
1.  Analyze SEO: Queues products for AI analysis
2.  Optimize SEO: Queues products for AI optimization

## IV. Data Storage

### A. Post Meta Fields
1.  ai_draft_title
2.  ai_draft_description
3.  ai_draft_meta_data
4.  ai_draft_alt_text

### B. Processing Log (Optional Custom Table)
1.  product_id
2.  timestamp
3.  action (analyze/optimize)
4.  status (pending/processing/completed/failed)
5.  log_message
6.  seo_score (optional)