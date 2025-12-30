import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
print("当前目录下有哪些文件：", os.listdir('.'))
def create_noise_texture(width, height, opacity=15):
    """
    创建一个噪点图层，模拟纸张的颗粒感
    """
    noise = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    pixels = noise.load()
    
    for x in range(width):
        for y in range(height):
            # 随机生成黑白噪点
            alpha = random.randint(0, opacity)
            if random.random() > 0.5:
                pixels[x, y] = (0, 0, 0, alpha)
            else:
                pixels[x, y] = (255, 255, 255, alpha)
    return noise

def generate_destiny_card(text_content, output_path="destiny_dish1.png"):
    # 1. 画布设置 (高宽比参考原图)
    width, height = 1079, 1755
    
    # 2. 创建背景：垂直线性渐变 (模拟宣纸从上到下的陈旧感)
    # 顶部颜色：极淡的米灰白
    top_color = (248, 248, 246) 
    # 底部颜色：带有红润感的复古纸色 (参考原图下方的光晕)
    bottom_color = (235, 228, 225) 
    
    base_image = Image.new("RGB", (width, height), top_color)
    draw = ImageDraw.Draw(base_image)
    
    # 手动绘制渐变
    for y in range(height):
        r = int(top_color[0] + (bottom_color[0] - top_color[0]) * y / height)
        g = int(top_color[1] + (bottom_color[1] - top_color[1]) * y / height)
        b = int(top_color[2] + (bottom_color[2] - top_color[2]) * y / height)
        draw.line([(0, y), (width, y)], fill=(r, g, b))

    # 3. 添加纸张噪点纹理 (让背景不那么“数码味”)
    noise_layer = create_noise_texture(width, height, opacity=10)
    base_image = Image.alpha_composite(base_image.convert("RGBA"), noise_layer)

    # 4. 字体设置
    # 注意：请确保目录下有该字体文件，否则需要修改路径
    font_path = "./i.ttf"
    # macOS 自带的宋体路径
    #font_path = "/System/Library/Fonts/Supplemental/Songti.ttc"

    try:
        # 大标题字体
        font_large = ImageFont.truetype(font_path, 100)
        # 小标题/正文字体
        font_small = ImageFont.truetype(font_path, 50)
        font_body = ImageFont.truetype(font_path, 36)
    except (OSError, IOError):
        # 如果指定字体加载失败，回退到默认字体
        font_large = ImageFont.load_default()
        font_small = ImageFont.load_default()
        font_body = ImageFont.load_default()

    draw = ImageDraw.Draw(base_image)
    
    # 5. 定义墨色 (不是纯黑，是深灰带一点点暖色，模拟墨汁)
    ink_color = (35, 30, 30, 255)
    
    # 6. 排版内容
    

    # 主菜名 (需要自动换行或手动分行)
    # 原图是：芝麻酱拌薄荷 (换行) 巧克力意大利面
    title_line_1 = " "
    title_line_2 = " "
    title_line_23 = "你是我的「耶穌」"

    # 绘制主标题 (带有一点点模糊效果模拟墨晕，这里直接用高精绘制)
    draw.text((80, 700), title_line_1, font=font_large, fill=ink_color)
    draw.text((70, 1020), title_line_23, font=font_large, fill=ink_color)
    # 保存
    base_image = base_image.convert("RGB")
    base_image.save(output_path)
    print(f"图像已生成: {output_path}")

# 执行生成
if __name__ == "__main__":
    generate_destiny_card("示例内容")