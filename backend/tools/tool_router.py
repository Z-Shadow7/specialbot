from tools.image_tools import generate_image, edit_image


class ToolRouter:

    @staticmethod
    def execute(tool_name, data):

        if tool_name == "text_to_image":
            return generate_image(data["prompt"])

        elif tool_name == "image_to_image":
            return edit_image(
                data["prompt"],
                data["image_path"]
            )

        else:
            raise ValueError("Unknown tool")