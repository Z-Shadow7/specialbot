from ai.groq_client import groq_manager


response = groq_manager.generate_response(
    messages=[
        {
            "role": "user",
            "content": "Hello"
        }
    ]
)

print(response)