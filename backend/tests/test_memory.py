from ai.memory_manager import memory_manager


memory_manager.process_memory(
    "My favorite anime is Bleach"
)

results = memory_manager.retrieve_memories(
    "anime"
)

print(results)