import onnx
model = onnx.load(r"d:\devprojects\fruite ninja\models\onnx\latest_v2.onnx")
for input in model.graph.input:
    shape = []
    for dim in input.type.tensor_type.shape.dim:
        shape.append(getattr(dim, "dim_value", -1))
    print(f"Input Name: {input.name}, Shape: {shape}")
