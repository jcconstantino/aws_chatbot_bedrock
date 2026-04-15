# HRIS Chatbot — ClickOps Deployment Guide (AWS Console)

**Project:** HRIS (Human Resource Information System) — HR Assistant Chatbot  
**Knowledge Base Type:** Amazon S3 Document Data Source  
**Version:** 1.0  
**Date:** April 14, 2026  
**Architecture Reference:** [HRIS-Chatbot-Architecture.drawio](./HRIS-Chatbot-Architecture.drawio)

---

This guide walks you through building the HRIS chatbot architecture via the AWS Management Console (ClickOps), following the order of dependencies. Each phase is independently testable.

The Knowledge Base uses an **S3 data source** — you upload your HR documents (employee handbook, leave policies, benefits guides, payroll FAQs, company policies) to an S3 bucket, and Bedrock automatically chunks, embeds, and indexes them for retrieval.

---

## Prerequisites

- An AWS account with admin access (or scoped IAM permissions for the services below)
- Your HR documents ready for upload (PDFs, Word docs, Markdown, text files)
- A region that supports Amazon Bedrock Knowledge Bases (e.g., `us-east-1`)
- Node.js installed locally to build the React app

✅ **Best Practice:** Pick a single region and deploy everything there to minimize latency and cross-region data transfer costs.

---

## Phase 1 — Enable Amazon Bedrock Foundation Models

1. Go to **Amazon Bedrock Console** → **Model catalog**
2. Verify these models are available:
   - **Amazon Nova Lite** — for response generation
   - **Amazon Titan Embeddings G1 - Text** — for vector embeddings
3. Open each in the **Playground** and send a test message to confirm they work

✅ **Best Practices:**
- Titan Embeddings is used by the Knowledge Base automatically for vectorization.
- Nova Lite is cost-effective for text generation. Upgrade to Nova Pro or Claude if response quality is insufficient.

---

## Phase 2 — S3 Bucket for HR Knowledge Documents

### 2A — Create the Document Bucket

1. Go to **S3 Console** → **Create bucket**
2. Configure:
   - **Bucket name:** `hris-chatbot-knowledge-docs` (must be globally unique)
   - **Region:** Same as Bedrock (e.g., `us-east-1`)
   - **Object Ownership:** ACLs disabled
   - **Block Public Access:** ✅ Block *all* public access
   - **Bucket Versioning:** Enable (allows rollback of document changes)
   - **Default encryption:** SSE-S3
3. Click **Create bucket**

### 2B — Upload HR Documents

4. Create a folder structure:
   ```
   hris-chatbot-knowledge-docs/
   ├── documents/
   │   ├── policies/
   │   │   ├── employee-handbook.pdf
   │   │   ├── code-of-conduct.pdf
   │   │   ├── remote-work-policy.pdf
   │   │   └── disciplinary-policy.pdf
   │   ├── leave/
   │   │   ├── leave-policy.pdf
   │   │   ├── leave-types-and-balances.md
   │   │   └── holiday-calendar-2026.pdf
   │   ├── payroll/
   │   │   ├── payroll-schedule.pdf
   │   │   ├── tax-withholding-guide.pdf
   │   │   └── payslip-faq.md
   │   ├── benefits/
   │   │   ├── health-insurance-guide.pdf
   │   │   ├── retirement-plan-summary.pdf
   │   │   └── wellness-program.md
   │   ├── onboarding/
   │   │   ├── new-hire-checklist.pdf
   │   │   └── it-setup-guide.md
   │   └── training/
   │       ├── training-catalog.pdf
   │       └── certification-reimbursement-policy.md
   ```
5. Click **Upload** → upload your documents into the appropriate folders

✅ **Best Practices:**
- Use a clear folder structure — it helps with debugging and selective syncing.
- Keep documents focused — one topic per document improves retrieval quality.
- Remove duplicate content across documents to avoid conflicting answers.
- Redact any sensitive PII from documents before uploading (SSNs, bank account numbers, etc.).

---

## Phase 3 — Amazon Bedrock Knowledge Base

### 3A — Create the Knowledge Base

1. Go to **Amazon Bedrock Console** → **Knowledge bases** → **Create knowledge base**
2. **Knowledge base details:**
   - **Name:** `HRIS-Chatbot-KB`
   - **Description:** "Knowledge base for HRIS chatbot — HR policies, leave, payroll, benefits"
   - **IAM role:** Select **Create and use a new service role**
3. Click **Next**

### 3B — Configure Data Source (S3)

4. **Data source type:** Select **Amazon S3**
5. **Data source name:** `hr-documents`
6. **S3 URI:** `s3://hris-chatbot-knowledge-docs/documents/`
7. Click **Next**

### 3C — Configure Embeddings & Vector Store

8. **Embeddings model:** Select **Titan Embeddings G1 - Text**
9. **Vector database:** Select **Quick create a new vector store** (auto-provisions OpenSearch Serverless)
10. **Chunking strategy:** Select **Default chunking** (or **Fixed-size chunking** with ~300 tokens and 20% overlap)
11. Click **Next** → Review → **Create knowledge base**
12. Wait for status: **Ready**

### 3D — Sync the Data Source

13. Go to **Data sources** → select `hr-documents`
14. Click **Sync**
15. Wait for status: **Completed**
16. Verify **Source files** count matches your uploaded documents

### 3E — Test the Knowledge Base

17. Click **Test** (right panel)
18. Select **Amazon Nova Lite** as the model
19. Ask: "How do I apply for leave?" or "What are the health insurance options?"
20. Verify you get a grounded response with citations

### 3F — Note the Knowledge Base ID

- Copy the **Knowledge Base ID** (e.g., `ABCDEF1234`) — needed for Lambda.

---

## Phase 4 — Query Handler Lambda Function

### 4A — Create the IAM Role

1. Go to **IAM Console** → **Roles** → **Create role**
2. **Trusted entity:** AWS service → **Lambda**
3. Attach policies:
   - `AWSLambdaBasicExecutionRole`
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
4. **Role name:** `hris-chatbot-query-handler-lambda-role`
5. Click **Create role**

✅ **Best Practice:** Once confirmed working, scope `Resource` to your specific Knowledge Base ARN and model ARN.

### 4B — Create the Lambda Function

1. Go to **Lambda Console** → **Create function**
2. **Function name:** `hris-chatbot-query-handler`
3. **Runtime:** Python 3.12
4. **Architecture:** arm64
5. **Execution role:** Use existing role → `hris-chatbot-query-handler-lambda-role`
6. Click **Create function**

### 4C — Configure the Function

7. **General configuration** → Edit:
   - **Memory:** 256 MB
   - **Timeout:** 30 seconds
8. **Environment variables** → Add:
   - `KB_ID` = (your Knowledge Base ID from Phase 3F)
   - `MODEL_ARN` = `arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-lite-v1:0`

### 4D — Add the Code

9. Replace `lambda_function.py` with:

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
      "body": "{\"query\": \"How many vacation days do I get per year?\", \"sessionId\": null}"
    }
    ```
12. Verify you get a `200` response with an answer and citations

---

## Phase 5 — API Gateway

1. Go to **API Gateway Console** → **Create API** → **REST API** → **Build**
2. **API name:** `HRIS-Chatbot-API`
3. **Endpoint type:** Regional

### 5A — Create Resource & Method

4. **Create resource:** `/query`
5. On `/query`, **Create method:** `POST`
   - **Integration type:** Lambda Function
   - **Lambda function:** `hris-chatbot-query-handler`
   - **Use Lambda Proxy integration:** ✅ Enable

### 5B — Enable CORS

6. Select `/query` → **Enable CORS**
   - **Access-Control-Allow-Origin:** `*` (restrict later)
   - **Access-Control-Allow-Headers:** `Content-Type`
   - **Access-Control-Allow-Methods:** `POST,OPTIONS`

### 5C — Deploy

7. **Actions** → **Deploy API** → Stage name: `prod`
8. Note the **Invoke URL**

### 5D — Configure Throttling

9. **Stage** → `prod` → **Settings**: Rate = 50 req/sec, Burst = 100

---

## Phase 6 — Connect the HRIS Website to the API

### 6A — Update the Chatbot Code

In `hris-website/src/components/HrisChatbot.js`, replace the `API_URL`:

```javascript
const API_URL = 'https://YOUR-API-ID.execute-api.us-east-1.amazonaws.com/prod/query';
```

Replace `YOUR-API-ID` with your actual API Gateway invoke URL from Phase 5C.

### 6B — Build the React App

```bash
cd hris-website
npm install
npm run build
```

---

## Phase 7 — Deploy to S3 + CloudFront

### 7A — Create the S3 Hosting Bucket

1. Go to **S3 Console** → **Create bucket**
   - **Bucket name:** `hris-chatbot-website` (globally unique)
   - **Block Public Access:** ✅ Block all
2. Click **Create bucket**

### 7B — Upload Build Files

3. Upload all contents of `hris-website/build/` to the bucket root

### 7C — Create CloudFront Distribution

4. Go to **CloudFront Console** → **Create distribution**
   - **Origin domain:** Select your S3 bucket
   - **Origin access:** OAC → Create new OAC
   - **Viewer protocol policy:** Redirect HTTP to HTTPS
   - **Default root object:** `index.html`
5. Click **Create distribution**

### 7D — Update S3 Bucket Policy

6. Copy the policy CloudFront provides and paste it into your S3 bucket policy

### 7E — Configure Error Pages for SPA

7. CloudFront → **Error pages** → Create custom error responses:
   - 403 → `/index.html` → 200
   - 404 → `/index.html` → 200

### 7F — Wait & Test

8. Wait for status: **Deployed**
9. Visit `https://d1234abcdef.cloudfront.net`

---

## Phase 8 — Lock Down CORS

1. **API Gateway:** Update CORS origin to `https://your-cloudfront-domain.cloudfront.net`
2. **Lambda:** Update `Access-Control-Allow-Origin` header to match
3. **Re-deploy** the API to `prod` stage

✅ **Best Practice:** Never leave `Access-Control-Allow-Origin: *` in production.

---

## Phase 9 — Monitoring & Alarms

1. **CloudWatch Alarms:**
   - Lambda errors > 5 in 5 minutes
   - API Gateway 5xx > 10 in 5 minutes
   - Lambda duration > 15 seconds
2. **SNS topic** → subscribe your HR team email
3. Set a **billing alarm** in AWS Budgets

---

## Phase 10 — Ongoing Document Management

| Action | Steps |
|---|---|
| **Add documents** | Upload to S3 → Re-sync data source |
| **Update documents** | Upload updated file (same key) → Re-sync |
| **Remove documents** | Delete from S3 → Re-sync |
| **Automate syncs** | EventBridge schedule or S3 Event → Lambda → StartIngestionJob |

---

## Security Checklist

| Item | Action |
|---|---|
| S3 document bucket | Block all public access, Bedrock service role only ✅ |
| S3 website bucket | Block all public access, CloudFront OAC only ✅ |
| API Gateway CORS | Restrict to CloudFront domain ✅ |
| IAM roles | Least-privilege, scoped resources ✅ |
| API throttling | Rate limit enabled ✅ |
| Encryption | S3 SSE, HTTPS only ✅ |
| Logging | CloudWatch on Lambda and API Gateway ✅ |
| HR data sensitivity | Redact PII from knowledge base documents ✅ |
| Bedrock guardrails | Filter inappropriate or off-topic content ✅ |

---

## Build Order Summary

| Phase | Service | Time Estimate |
|---|---|---|
| 1 | Bedrock Foundation Models | 5 min |
| 2 | S3 Document Bucket | 5 min |
| 3 | Bedrock Knowledge Base | 15 min |
| 4 | Query Handler Lambda | 15 min |
| 5 | API Gateway | 15 min |
| 6 | Connect Frontend | 10 min |
| 7 | S3 + CloudFront | 20 min |
| 8 | Lock Down CORS | 5 min |
| 9 | Monitoring & Alarms | 10 min |
| 10 | Document Management | ongoing |
| **Total** | | **~1.5–2 hours** |
