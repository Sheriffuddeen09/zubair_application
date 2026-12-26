
import {
    createContext,
    useCallback,
    useContext,
    useState,
} from "react";

import ProcessingOverlay from "../components/loading/ProcessingOverlay"

const ProcessingContext = createContext(null);

export function ProcessingProvider({ children }) {
    const [visible, setVisible] = useState(false);

    const showProcessing = useCallback(() => {
        setVisible(true);
    }, []);

    const hideProcessing = useCallback(() => {
        setVisible(false);
    }, []);

    return (
        <ProcessingContext.Provider
            value={{ showProcessing, hideProcessing }}
        >
            {children}

            <ProcessingOverlay visible={visible} />
        </ProcessingContext.Provider>
    );
}

export function useProcessing() {
    const context = useContext(ProcessingContext);

    if (!context) {
        throw new Error(
            "useProcessing must be used inside ProcessingProvider"
        );
    }

    return context;
}
