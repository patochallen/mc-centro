import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

export default class SceneBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state: { error: string | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('No se pudo iniciar la escena 3D.', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="scene-error" role="alert">
          <h2>No se pudo iniciar el 3D</h2>
          <p>{this.state.error}</p>
          <p>Revisá el soporte WebGL del navegador y volvé a cargar.</p>
          <button onClick={() => location.reload()}>Volver a cargar</button>
        </div>
      );
    }
    return this.props.children;
  }
}
