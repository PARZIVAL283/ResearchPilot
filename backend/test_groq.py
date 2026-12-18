from app.ai_service import generate_ai_response

response = generate_ai_response(
    "Explain what Artificial Intelligence is in three sentences."
)

print("\nGroq AI Response:\n")
print(response)