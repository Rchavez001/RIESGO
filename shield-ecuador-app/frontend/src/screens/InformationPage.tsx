import React, { useEffect } from 'react'
import { CinematicPublicShell } from '../components/CinematicPublicShell'

export function InformationPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Información — CiberDojo'
    return () => { document.title = previous }
  }, [])

  return <CinematicPublicShell><div className="cinema-container cinema-section">
    <span className="cinema-eyebrow">SOBRE CIBERDOJO</span>
    <h1 className="cinema-page-title">Información</h1>
    <p className="cinema-lead">CiberDojo es un proyecto social que enseña gratuitamente fundamentos de ciberseguridad a personas sin conocimientos informáticos. Su propósito es ayudarles a reconocer engaños, proteger su información y adoptar hábitos seguros para reducir el riesgo de ser víctimas de ciberdelincuentes y estafas digitales.</p>

    <h2>Uso transparente de la inteligencia artificial</h2>
    <p>CiberDojo utiliza inteligencia artificial para desarrollar su software y crear las imágenes que forman parte de la plataforma.</p>
    <p>Las preguntas educativas y sus opciones de respuesta múltiple también se generan mediante inteligencia artificial. Este contenido queda pendiente de revisión y no se publica automáticamente: un operador humano debe revisarlo, realizar las correcciones que correspondan y aprobarlo antes de su publicación.</p>
    <p>Así, CiberDojo combina las capacidades de la inteligencia artificial con la supervisión humana para acercar la educación en ciberseguridad a más personas. Aunque este proceso busca ofrecer contenido claro y confiable, pueden existir errores; por ello, agradecemos que los usuarios comuniquen cualquier información que consideren incorrecta o confusa.</p>
  </div></CinematicPublicShell>
}
