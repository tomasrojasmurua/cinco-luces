"""Lo mismo que screens, en celulares altos, tablet, computador y horizontal."""
import screens

LARGE = [(393, 797), (393, 852), (430, 932), (768, 1024), (1280, 720), (844, 390)]


def run(lab):
    screens.run(lab, LARGE)
