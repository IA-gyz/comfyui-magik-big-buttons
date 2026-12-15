class MagikBigIntegerNode:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "bigIntegerValue": (
                    "INT",
                    {
                        "default": 1,
                        "min": 1,
                        "max": 999999,
                    },
                ),
            }
        }

    RETURN_TYPES = ("INT",)
    RETURN_NAMES = (" ",)
    FUNCTION = "get_value"
    CATEGORY = "Magik/Widget"

    def get_value(self, bigIntegerValue):
        return (bigIntegerValue,)
