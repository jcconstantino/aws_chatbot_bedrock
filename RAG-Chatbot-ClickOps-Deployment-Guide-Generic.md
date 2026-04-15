# RAG Chatbot on AWS — ClickOps Deployment Guide (AWS Console)

**Architecture Pattern:** Retrieval-Augmented Generation (RAG) Chatbot  
**Knowledge Base Type:** Amazon S3 Document Data Source  
**Version:** 1.0  
**Date:** April 14, 2026  
**Architecture Reference:** [RAG-Chatbot-Architecture-Flow-Generic.md](./RAG-Chatbot-Architecture-Flow-Generic.md)

---

This guide walks you through building a complete RAG chatbot architecture via the AWS Management Console (ClickOps), following the order of dependencies. Each phase is independently testable before moving to the next.

The Knowledge Base uses an **S3 data source** — you upload your documents (PDFs, TXT, HTML, MD, CSV, DOC/DOCX) to an S3 bucket, and Bedrock automatically chunks, embeds, and indexes them for retrieval.

---

## Prerequisites

- An AWS account with admin access (or scoped IAM permissions for the services below)
- Your source documents ready for upload (PDFs, text files, HTML, Markdown, CSV, or Word documents)
- A region that supports Amazon Bedrock Knowledge Bases (e.g., `us-east-1`, `us-west-2`)
- Node.js installed locally to build the frontend app (if using React)

✅ **Best Practice:** Pick a single region and deploy everything there to minimize latency and cross-region data transfer costs.

---

## Phase 1 — Enable Amazon Bedrock Foundation Models

1. Go to **Amazon Bedrock Console** → **Model catalog**
2. Verify these models are available:
   - **Your chosen LLM** (e.g., Amazon Nova Lite, Claude Sonnet, etc.) — for response generation
   - **Amazon Titan Embeddings G1 - Text** — for vector embeddings
3. Open each in the **Playground** and send a test message to confirm they work

> **Note:** As of 2026, serverless foundation models are automatically enabled when first invoked. Account administrators can control access via IAM policies and Service Control Policies.

✅ **Best Practices:**
- Titan Embeddings is used by the Knowledge Base automatically for vectorization.
- Start with a cost-effective model (e.g., Nova Lite) and upgrade to a higher-quality model only if response quality is insufficient.

---

## Phase 2 — S3 Bucket for Knowledge Base Documents

### 2A — Create the Document Bucket

1. Go to **S3 Console** → **Create bucket**
2. Configure:
   - **Bucket name:** `my-chatbot-knowledge-docs` (must be globally unique — use your project name)
   - **Region:** Same region as your Bedrock deployment (e.g., `us-east-1`)
   - **Object Ownership:** ACLs disabled (recommended)
   - **Block Public Access:** ✅ Block *all* public access
   - **Bucket Versioning:** Enable (recommended — allows rollback of document changes)
   - **Default encryption:** SSE-S3 (enabled by default)
3. Click **Create bucket**

### 2B — Organize and Upload Documents

4. Create a folder structure in the bucket:
   ```
   my-chatbot-knowledge-docs/
   ├── documents/
   │   ├── policies/
   │   │   ├── return-policy.pdf
   │   │   └── shipping-policy.pdf
   │   ├── faqs/
   │   │   ├── general-faq.md
   │   │   └── product-faq.md
   │   └── guides/
   │       ├── getting-started.pdf
   │       └── troubleshooting.md
   ```
5. Click **Upload** → upload your documents into the appropriate folders

✅ **Best Practices:**
- Use a clear folder structure — it helps with debugging and selective syncing later.
- Keep documents focused and well-structured — one topic per document improves retrieval quality.
- Remove duplicate content across documents to avoid conflicting answers.
- Supported formats: PDF, TXT, HTML, MD, CSV, DOC, DOCX, XLS, XLSX.
- Maximum file size: 50 MB per document.

---

## Phase 3 — Amazon Bedrock Knowledge Base

### 3A — Create the Knowledge Base

1. Go to **Amazon Bedrock Console** → **Knowledge bases** → **Create knowledge base**
2. **Knowledge base details:**
   - **Name:** `my-chatbot-kb` (use your project name)
   - **Description:** "Knowledge base for [your project] chatbot — document-based Q&A"
   - **IAM role:** Select **Create and use a new service role** (Bedrock will auto-create it)
3. Click **Next**

### 3B — Configure Data Source (S3)

4. **Data source type:** Select **Amazon S3**
5. **Data source name:** `project-documents`
6. **S3 URI:** Browse and select your bucket: `s3://my-chatbot-knowledge-docs/documents/`
   - You can point to the root or a specific subfolder
7. Click **Next**

✅ **Best Practices:**
- Point the data source to a specific folder (e.g., `/documents/`) rather than the bucket root — this avoids accidentally indexing non-document files.
- You can create multiple data sources on the same Knowledge Base for different document categories.

### 3C — Configure Embeddings & Vector Store

8. **Embeddings model:** Select **Titan Embeddings G1 - Text**
9. **Vector database:** Select **Quick create a new vector store** (auto-provisions Amazon OpenSearch Serverless)
10. **Chunking strategy:** Select **Default chunking** (or **Fixed-size chunking** with ~300 tokens and 20% overlap)

✅ **Best Practices:**
- Use **Quick create** for OpenSearch Serverless — it handles collection creation, index mapping, and access policies automatically.
- If using fixed-size chunking, 200–300 tokens with 10–20% overlap balances precision and context.
- Don't use "No chunking" — large documents will degrade retrieval quality.

11. Click **Next** → Review → **Create knowledge base**
12. Wait for status: **Ready**

### 3D — Sync the Data Source

13. Go to **Data sources** → select `project-documents`
14. Click **Sync** to trigger the first ingestion
15. Wait for status: **Completed**
16. Check sync history — verify **Source files** count matches the number of documents you uploaded

> **Note:** Re-sync whenever you add, update, or remove documents from the S3 bucket. You can also set up an automated sync schedule (daily, weekly) or trigger syncs via the API.

### 3E — Test the Knowledge Base

17. In the Knowledge Base page, click **Test** (right panel)
18. Select your chosen LLM as the model
19. Ask a question that your documents should answer
20. Verify you get a grounded response with citations pointing to your S3 documents

### 3F — Note the Knowledge Base ID

- Copy the **Knowledge Base ID** (e.g., `ABCDEF1234`) — you'll need it for the Lambda function.

---

## Phase 4 — Query Handler Lambda Function

### 4A — Create the IAM Role

1. Go to **IAM Console** → **Roles** → **Create role**
2. **Trusted entity:** AWS service → **Lambda**
3. Attach policies:
   - `AWSLambdaBasicExecutionRole` (for CloudWatch Logs)
   - Create an **inline policy** for Bedrock:
     ```json
     {
       "Version": "2012-10-17",
       "Statement": [
         {
           "Effect": "Allow",
           "Action": [
             "bedrock:RetrieveAndGenerate",
             "bedrock:Retrieve",
             "bedrock:InvokeModel"
           ],
           "Resource": "*"
         }
       ]
     }
     ```
4. **Role name:** `my-chatbot-query-handler-lambda-role`
5. Click **Create role**

✅ **Best Practices:**
- Once confirmed working, scope the `Resource` to your specific Knowledge Base ARN and model ARN.
- Never leave `Resource: "*"` in production long-term.

### 4B — Create the Lambda Function

1. Go to **Lambda Console** → **Create function**
2. **Function name:** `my-chatbot-query-handler`
3. **Runtime:** Python 3.12
4. **Architecture:** arm64 (Graviton — cheaper and faster)
5. **Execution role:** Use existing role → `my-chatbot-query-handler-lambda-role`
6. Click **Create function**

### 4C — Configure the Function

7. **General configuration** → Edit:
   - **Memory:** 256 MB
   - **Timeout:** 30 seconds
8. **Environment variables** → Add:
   - `KB_ID` = (your Knowledge Base ID from Phase 3F)
   - `MODEL_ARN` = `arn:aws:bedrock:<region>::foundation-model/<model-id>` (e.g., `arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-lite-v1:0`)

### 4D — Add the Code

9. In the **Code** tab, replace the contents of `lambda_function.py` with:

```python
import json
import os
import boto3

bedrock = boto3.client("bedrock-agent-runtime")

KB_ID = os.environ["KB_ID"]
MODEL_ARN = os.environ["MODEL_ARN"]


def lambda_handler(event, context):
    body = json.loads(event.get("body", "{}"))
    query = body.get("query", "")
    session_id = body.get("sessionId")

    if not query:
        return response(400, {"error": "query is required"})

    params = {
        "input": {"text": query},
        "retrieveAndGenerateConfiguration": {
            "type": "KNOWLEDGE_BASE",
            "knowledgeBaseConfiguration": {
                "knowledgeBaseId": KB_ID,
                "modelArn": MODEL_ARN,
            },
        },
    }

    if session_id:
        params["sessionId"] = session_id

    try:
        result = bedrock.retrieve_and_generate(**params)

        citations = []
        for cite in result.get("citations", []):
            for ref in cite.get("retrievedReferences", []):
                loc = ref.get("location", {})
                uri = loc.get("s3Location", {}).get("uri") or \
                      loc.get("webLocation", {}).get("url", "")
                if uri and uri not in citations:
                    citations.append(uri)

        return response(200, {
            "answer": result["output"]["text"],
            "sessionId": result.get("sessionId"),
            "citations": citations,
        })

    except Exception as e:
        print(f"Bedrock error: {e}")
        return response(500, {"error": "Sorry, something went wrong. Please try again."})


def response(status, body):
    return {
        "statusCode": status,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
        },
        "body": json.dumps(body),
    }
```

10. Click **Deploy**

### 4E — Test the Lambda

11. Click **Test** → Create test event:
    ```json
    {
      "body": "{\"query\": \"What is your return policy?\", \"sessionId\": null}"
    }
    ```
12. Verify you get a `200` response with an answer and citations

✅ **Best Practices:**
- 30-second timeout is sufficient — if Bedrock takes longer, something is wrong.
- Use environment variables for KB ID and model ARN so you can change them without redeploying code.
- The `Access-Control-Allow-Origin: *` will be updated to your actual domain after frontend deployment.

---

## Phase 5 — API Gateway

1. Go to **API Gateway Console** → **Create API** → **REST API** → **Build**
2. **API name:** `My-Chatbot-API`
3. **Endpoint type:** Regional

### 5A — Create Resource & Method

4. **Create resource:** `/query`
5. On `/query`, **Create method:** `POST`
   - **Integration type:** Lambda Function
   - **Lambda function:** `my-chatbot-query-handler`
   - **Use Lambda Proxy integration:** ✅ Enable
6. Click **Save**

### 5B — Enable CORS

7. Select the `/query` resource → **Enable CORS**
8. Configure:
   - **Access-Control-Allow-Origin:** `*` (for testing — restrict to your CloudFront domain later)
   - **Access-Control-Allow-Headers:** `Content-Type`
   - **Access-Control-Allow-Methods:** `POST,OPTIONS`
9. Click **Enable CORS and replace existing CORS headers**

### 5C — Deploy

10. **Actions** → **Deploy API**
11. **Stage name:** `prod`
12. Note the **Invoke URL** (e.g., `https://abc123.execute-api.us-east-1.amazonaws.com/prod`)

### 5D — Test

13. Go to **POST /query** → **Test**
14. In the **Request Body** field, paste:
    ```json
    {"query": "What is your return policy?", "sessionId": null}
    ```
15. Verify you get a `200` response with an answer

### 5E — Configure Throttling (Recommended)

16. Go to **Stage** → `prod` → **Settings**:
    - **Throttling:** Rate = 50 requests/sec, Burst = 100

✅ **Best Practices:**
- Enable throttling to prevent abuse and unexpected Bedrock costs.
- Use Lambda proxy integration — it's simpler and gives Lambda full control over the response.
- Enable **CloudWatch Logs** on the stage for debugging.

---

## Phase 6 — Build & Connect the Frontend

### 6A — Update the Chatbot Code

In your frontend chatbot component, configure the API call to your API Gateway endpoint:

```javascript
const API_URL = 'https://YOUR-API-ID.execute-api.<region>.amazonaws.com/prod/query';

// State for session continuity
const [sessionId, setSessionId] = useState(null);

const handleSend = async (userQuery) => {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: userQuery, sessionId }),
    });
    const data = await res.json();

    if (data.answer) {
      setSessionId(data.sessionId);
      // Display data.answer and data.citations in your UI
    }
  } catch (err) {
    // Handle network errors
  }
};
```

> **Important:** Replace `YOUR-API-ID` and `<region>` with your actual API Gateway invoke URL from Phase 5C.

### 6B — Build the App

```bash
cd your-frontend-app
npm install
npm run build
```

This creates a `build/` (or `dist/`) folder with production-ready static files.

---

## Phase 7 — Deploy to S3 + CloudFront

### 7A — Create the S3 Hosting Bucket

1. Go to **S3 Console** → **Create bucket**
2. Configure:
   - **Bucket name:** `my-chatbot-website` (must be globally unique)
   - **Region:** Same as your other resources (e.g., `us-east-1`)
   - **Object Ownership:** ACLs disabled
   - **Block Public Access:** ✅ Block *all* public access (CloudFront will access it via OAC)
   - **Bucket Versioning:** Disable (not needed for static hosting)
3. Click **Create bucket**

> **Note:** This is a separate bucket from your knowledge base documents bucket (Phase 2). Keep them separate for security and clarity.

### 7B — Upload the Build Files

4. Open the `my-chatbot-website` bucket
5. Click **Upload** → upload all contents of your `build/` folder
   - Make sure `index.html` is at the root level of the bucket (not inside a `build/` subfolder)

### 7C — Create a CloudFront Distribution

6. Go to **CloudFront Console** → **Create distribution**
7. **Origin:**
   - **Origin domain:** Select your S3 bucket (`my-chatbot-website.s3.<region>.amazonaws.com`)
   - **Origin access:** Select **Origin access control settings (OAC)**
   - Click **Create new OAC** → use defaults → **Create**
8. **Default cache behavior:**
   - **Viewer protocol policy:** Redirect HTTP to HTTPS
   - **Allowed HTTP methods:** GET, HEAD
   - **Cache policy:** CachingOptimized
9. **Settings:**
   - **Default root object:** `index.html`
   - **Price class:** Use only North America and Europe (cheapest) or All edge locations
10. Click **Create distribution**

### 7D — Update S3 Bucket Policy

11. After creating the distribution, CloudFront will show a banner: **"Copy policy"**
12. Go to your S3 bucket → **Permissions** → **Bucket policy** → paste the policy CloudFront provided:
    ```json
    {
      "Version": "2012-10-17",
      "Statement": [
        {
          "Sid": "AllowCloudFrontServicePrincipal",
          "Effect": "Allow",
          "Principal": {
            "Service": "cloudfront.amazonaws.com"
          },
          "Action": "s3:GetObject",
          "Resource": "arn:aws:s3:::my-chatbot-website/*",
          "Condition": {
            "StringEquals": {
              "AWS:SourceArn": "arn:aws:cloudfront::<ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>"
            }
          }
        }
      ]
    }
    ```

### 7E — Configure Error Pages for SPA Routing

13. Go back to your CloudFront distribution → **Error pages** tab
14. **Create custom error response:**
    - **HTTP error code:** 403
    - **Customize error response:** Yes
    - **Response page path:** `/index.html`
    - **HTTP response code:** 200
15. Repeat for error code **404** with the same settings

> This ensures your single-page application handles client-side routing — all paths serve `index.html`.

### 7F — Wait for Deployment

16. Wait for CloudFront distribution status: **Deployed** (takes 5–10 minutes)
17. Note the **Distribution domain name** (e.g., `d1234abcdef.cloudfront.net`)
18. Visit `https://d1234abcdef.cloudfront.net` — your chatbot website should load

✅ **Best Practices:**
- Keep S3 bucket private — only CloudFront accesses it via OAC.
- Always redirect HTTP to HTTPS.
- Use custom error pages so SPA client-side routing works.

---

## Phase 8 — Lock Down CORS to Your Domain

Now that you have your CloudFront domain, restrict CORS:

### 8A — Update API Gateway CORS

1. Go to **API Gateway Console** → your API → `/query` resource
2. **Enable CORS** → update:
   - **Access-Control-Allow-Origin:** `https://d1234abcdef.cloudfront.net` (your actual CloudFront domain)
3. **Re-deploy** the API to the `prod` stage

### 8B — Update Lambda CORS Header

4. Go to **Lambda Console** → your query handler function
5. In the code, update the `Access-Control-Allow-Origin` header:
   ```python
   "Access-Control-Allow-Origin": "https://d1234abcdef.cloudfront.net",
   ```
6. Click **Deploy**

✅ **Best Practice:** Never leave `Access-Control-Allow-Origin: *` in production.

---

## Phase 9 — Monitoring & Alarms

1. Go to **CloudWatch Console** → **Alarms** → **Create alarm**
2. Create alarms for:
   - **Lambda errors** (Errors metric > 5 in 5 minutes)
   - **API Gateway 5xx** (5XXError metric > 10 in 5 minutes)
   - **Lambda duration** (alert if query handler exceeds 15 seconds)
3. **SNS topic** for notifications → subscribe your team email

✅ **Best Practices:**
- Monitor Bedrock token usage via CloudWatch to track costs.
- Set a **billing alarm** in AWS Budgets (e.g., alert at $50/month).
- Enable **X-Ray tracing** on Lambda and API Gateway for end-to-end request tracing.

---

## Phase 10 — Ongoing Document Management

### Adding New Documents

1. Upload new documents to your S3 knowledge base bucket (`my-chatbot-knowledge-docs/documents/`)
2. Go to **Bedrock Console** → **Knowledge bases** → your KB → **Data sources**
3. Click **Sync** to re-index

### Updating Existing Documents

1. Upload the updated file to S3 (same key/path overwrites the old version)
2. Re-sync the data source

### Removing Documents

1. Delete the file from S3
2. Re-sync the data source — Bedrock will remove the corresponding vectors

### Automating Syncs

- Use **EventBridge** to trigger a sync on a schedule (daily, weekly)
- Or use **S3 Event Notifications** → Lambda → Bedrock `StartIngestionJob` API to sync on every upload

✅ **Best Practices:**
- Keep a changelog of document updates for audit purposes.
- Test after each sync — ask questions about the updated content to verify.
- Monitor sync history for failed files and fix formatting issues.

---

## Security Checklist

| Item | Action |
|---|---|
| S3 document bucket | Block all public access, Bedrock service role access only ✅ |
| S3 website bucket | Block all public access, CloudFront OAC only ✅ |
| API Gateway CORS | Restrict to CloudFront domain, not `*` ✅ |
| IAM roles | Least-privilege — scoped to specific resources ✅ |
| API throttling | Rate limit enabled ✅ |
| Encryption | S3 SSE, CloudFront HTTPS only ✅ |
| Logging | CloudWatch Logs on Lambda and API Gateway ✅ |
| Bedrock guardrails | Consider adding Bedrock Guardrails to filter inappropriate content ✅ |

---

## Build Order Summary

| Phase | Service | Time Estimate |
|---|---|---|
| 1 | Bedrock Foundation Models | 5 min |
| 2 | S3 Document Bucket | 5 min |
| 3 | Bedrock Knowledge Base (S3 + OpenSearch) | 15 min |
| 4 | Query Handler Lambda | 15 min |
| 5 | API Gateway | 15 min |
| 6 | Build & Connect Frontend | 10 min |
| 7 | S3 + CloudFront Deployment | 20 min |
| 8 | Lock Down CORS | 5 min |
| 9 | Monitoring & Alarms | 10 min |
| 10 | Document Management (ongoing) | — |
| **Total** | | **~1.5–2 hours** |

This follows a dependency-first order: models → document storage → knowledge base → query path → API → frontend → hosting → security → observability. Each phase is independently testable before moving to the next.
